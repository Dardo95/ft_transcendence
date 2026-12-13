/** Loads, validates, and serves defensive copies of map definitions from disk. */
import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';

import { readdir, readFile } from 'node:fs/promises';

import { basename, extname, resolve, join } from 'node:path';

import { parseMapText, type LoadedMap } from './map-loader.js';

export interface MapSummary {
  id: string;
  width: number;
  height: number;
  spawnPointCount: number;
}

@Injectable()
export class MapRegistryService implements OnModuleInit {
  private readonly logger = new Logger(MapRegistryService.name);

  private readonly mapsDirectory = resolve(
    process.cwd(),
    process.env.MAPS_DIR ?? 'maps'
  );

  private maps = new Map<string, LoadedMap>();

  async onModuleInit(): Promise<void> {
    await this.loadFromDirectory();
  }

  /** Reads and validates all .txt map files, swapping the registry atomically only if all succeed. */
  async loadFromDirectory(
    directory: string = this.mapsDirectory
  ): Promise<void> {
    let entries;

    try {
      entries = await readdir(directory, {
        withFileTypes: true,
      });
    } catch (error) {
      throw new Error(
        `Cannot read maps directory "${directory}": ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }

    const files = entries
      .filter(
        (entry) =>
          entry.isFile() && extname(entry.name).toLowerCase() === '.txt'
      )
      .sort((a, b) => a.name.localeCompare(b.name));

    if (files.length === 0) {
      throw new Error(`No map files found in "${directory}"`);
    }

    const loadedMaps = new Map<string, LoadedMap>();
    const normalizedIds = new Set<string>();

    for (const file of files) {
      const extension = extname(file.name);
      const id = basename(file.name, extension);

      // Disallow path separators or unsafe characters in map IDs.
      if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
        throw new Error(`Invalid map filename: "${file.name}"`);
      }

      const normalizedId = id.toLowerCase();

      if (normalizedIds.has(normalizedId)) {
        throw new Error(`Duplicate map ID: "${id}"`);
      }

      normalizedIds.add(normalizedId);

      const filePath = join(directory, file.name);

      try {
        const content = await readFile(filePath, 'utf8');

        const map = parseMapText(id, content);

        loadedMaps.set(id, map);

        this.logger.log(`Loaded map "${id}" (${map.width}x${map.height})`);
      } catch (error) {
        throw new Error(
          `Failed to load map "${id}": ${
            error instanceof Error ? error.message : String(error)
          }`
        );
      }
    }

    // Atomically swap the registry only after every map loads and validates.
    this.maps = loadedMaps;

    this.logger.log(`Loaded ${this.maps.size} maps successfully`);
  }

  /** Returns a deep copy of the map so callers cannot mutate the cached template. */
  getMap(id: string): LoadedMap {
    const map = this.maps.get(id);

    if (!map) {
      throw new NotFoundException(
        `Map "${id}" not found. Available maps: ${this.getMapIds().join(', ')}`
      );
    }

    return {
      ...map,
      tiles: map.tiles.map((row) => [...row]),
      spawnPoints: Object.fromEntries(
        Object.entries(map.spawnPoints).map(([spawnId, position]) => [
          spawnId,
          { ...position },
        ])
      ),
    };
  }

  getMapIds(): string[] {
    return [...this.maps.keys()].sort();
  }

  /** Returns public map metadata without full tile matrices. */
  getAvailableMaps(): MapSummary[] {
    return [...this.maps.values()]
      .map((map) => ({
        id: map.id,
        width: map.width,
        height: map.height,
        spawnPointCount: Object.keys(map.spawnPoints).length,
      }))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  hasMap(id: string): boolean {
    return this.maps.has(id);
  }
}

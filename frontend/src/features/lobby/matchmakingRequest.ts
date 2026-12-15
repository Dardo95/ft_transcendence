/** Maps local lobby matchmaking payloads to the backend gateway request format. */
import type { MatchmakingPayload } from './types';

/** Game mode union expected by the backend `game:matchmaking` gateway event. */
export type ServerGameMode = 'PUBLIC' | 'PRIVATE' | 'PRACTICE';

export interface ServerMatchmakingRequest {
  mode: ServerGameMode;
  mapId: string;
  settings: MatchmakingPayload['settings'];
}

const MODE_TO_SERVER: Record<MatchmakingPayload['mode'], ServerGameMode> = {
  practice: 'PRACTICE',
  private: 'PRIVATE',
  public: 'PUBLIC',
};

/** Convert a local lobby matchmaking payload into the backend request shape. */
export function toServerMatchmakingRequest(
  payload: MatchmakingPayload
): ServerMatchmakingRequest {
  return {
    mode: MODE_TO_SERVER[payload.mode],
    mapId: payload.mapId,
    settings: payload.settings,
  };
}

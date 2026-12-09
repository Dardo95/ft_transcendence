// El parser de mapas vive en shared para que el backend y la demo
// compartan formato, símbolos y límites de tamaño.
export { parseMapText, type LoadedMap } from '@transcendence/shared';

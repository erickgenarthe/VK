// Fotos 360° renderizadas (Blender Cycles) de cada parada do tour: render/render_panos.py
import { TOUR_STOPS } from '../tourScript.js';

export const PANOS = Object.fromEntries(TOUR_STOPS.map((s) => [s.waypointId, `pano/${s.waypointId}.jpg`]));

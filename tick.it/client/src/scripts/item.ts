export type Lane =
  | 'lane-backlog'
  | 'lane-in-progress'
  | 'lane-review'
  | 'lane-done';

export type Prioritaet = 'hoch' | 'normal' | 'niedrig';

export type Board = {
  id: number;
  name: string;
};

export type Item = {
  id: string;
  titel: string;
  beschreibung?: string;
  date?: string;
  personen?: string[]; // Kürzel der zuständigen Personen
  prioritaet?: Prioritaet; // fehlt bei alten Karten -> gilt als 'normal'
  lane: Lane;
  boardId: number; // Board, zu dem die Karte gehört
};

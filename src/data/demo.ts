export type DemoTournament = {
  slug: string;
  number: string;
  name: string;
  dateLabel: string;
  location: string;
  club: string;
  status: "Inscripciones abiertas" | "Últimas plazas" | "Próximamente";
  categories: Array<"1.ª" | "2.ª" | "3.ª" | "4.ª">;
  modalities: Array<"Masculina" | "Mixta">;
};

export const demoTournaments: DemoTournament[] = [
  {
    slug: "prueba-1",
    number: "Prueba 01",
    name: "Sagunto Padel Cup",
    dateLabel: "Fechas por confirmar",
    location: "Sagunto",
    club: "Club por confirmar",
    status: "Próximamente",
    categories: ["1.ª", "2.ª", "3.ª", "4.ª"],
    modalities: ["Masculina", "Mixta"],
  },
];

export const demoRanking = [
  { position: 1, name: "Jugador de demostración A", points: 0, played: 0, wins: 0, losses: 0 },
  { position: 2, name: "Jugador de demostración B", points: 0, played: 0, wins: 0, losses: 0 },
];

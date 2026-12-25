export type Author = {
  id: string;
  name: string;
  role: string;
  photo: string;
  bio: string;
};

export const authors: Author[] = [
  {
    id: "rohit-malhotra",
    name: "Rohit Malhotra",
    role: "Truzo expert, Delhi",
    photo: "/media/people/rohit-malhotra.svg",
    bio: "Rohit walks buyers through registration offices, circle rates and locality trade-offs across Delhi and Gurugram. He writes the guides he wishes every first-time buyer had before signing an allotment letter.",
  },
  {
    id: "ananya-kapoor",
    name: "Ananya Kapoor",
    role: "Truzo expert, Gurugram",
    photo: "/media/people/ananya-kapoor.svg",
    bio: "Ananya compares under-construction and ready homes along the Gurugram corridors. She focuses on the costs that sit outside the brochure price.",
  },
  {
    id: "dev-patel",
    name: "Dev Patel",
    role: "Truzo expert, Noida",
    photo: "/media/people/dev-patel.svg",
    bio: "Dev helps buyers read loan offers, EMI schedules and bank paperwork. His guides show the arithmetic behind a monthly instalment.",
  },
  {
    id: "meera-iyer",
    name: "Meera Iyer",
    role: "Truzo expert, Bengaluru",
    photo: "/media/people/meher-qureshi.svg",
    bio: "Meera advises on layouts, interiors and how a floor plan will feel to live in. She separates traditional Vastu preferences from practical checks.",
  },
  {
    id: "truzo-team",
    name: "Truzo team",
    role: "Truzo editorial desk",
    photo: "/media/people/gap-desk.svg",
    bio: "The Truzo desk collects questions buyers ask most often and turns the answers into plain-language guides.",
  },
];

export function authorById(id: string): Author {
  return authors.find((author) => author.id === id) ?? authors[authors.length - 1];
}

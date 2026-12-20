export const PROVIDERS = [
  { id: "p1", name: "Dr. Sara Nabil", specialty: "Dentistry", rating: 4.9, fee: 350, services: ["Checkup", "Cleaning", "Filling"] },
  { id: "p2", name: "Dr. Omar Adel", specialty: "Dermatology", rating: 4.8, fee: 400, services: ["Skin consult", "Laser session"] },
  { id: "p3", name: "Dr. Mona Khalil", specialty: "Pediatrics", rating: 5.0, fee: 300, services: ["Child checkup", "Vaccination"] },
  { id: "p4", name: "Dr. Karim Samy", specialty: "Physiotherapy", rating: 4.7, fee: 250, services: ["Assessment", "Rehab session"] },
];
export const SPECIALTIES = ["All", ...new Set(PROVIDERS.map(p => p.specialty))];

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DIVISION_A = [
  "Bunglers",
  "Blue Collar Brick Layers",
  "Roger That",
  "Rickey's Rebels",
  "Zyn Dynasty",
];

async function main() {
  for (const name of DIVISION_A) {
    await prisma.team.updateMany({ where: { name }, data: { division: "A" } });
  }
  await prisma.team.updateMany({
    where: { name: { notIn: DIVISION_A } },
    data: { division: "B" },
  });
  console.log("Divisions set");
}

main().then(() => prisma.$disconnect());

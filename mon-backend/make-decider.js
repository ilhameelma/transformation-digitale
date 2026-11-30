// Sans argument : liste les comptes et leur rôle.
// Avec un e-mail : passe ce compte en décideur.
//   docker-compose exec backend node make-decider.js
//   docker-compose exec backend node make-decider.js prenom.nom@commune.ma
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const saisi = (process.argv[2] || '').trim();
    const comptes = await prisma.user.findMany({ select: { id: true, email: true, role: true } });

    if (!saisi) {
        if (comptes.length === 0) console.log('Aucun compte dans la base.');
        comptes.forEach((c) => console.log(`${c.id}\t${c.role}\t${c.email}`));
        return;
    }

    // on retrouve le compte sans tenir compte des majuscules
    const compte = comptes.find((c) => c.email.toLowerCase() === saisi.toLowerCase());
    if (!compte) {
        console.error(`Aucun compte avec l'adresse « ${saisi} ». Comptes existants :`);
        comptes.forEach((c) => console.error(`  ${c.role}\t${c.email}`));
        process.exitCode = 1;
        return;
    }
    const maj = await prisma.user.update({ where: { id: compte.id }, data: { role: 'decider' } });
    console.log(`OK : ${maj.email} -> ${maj.role}`);
}

main()
    .catch((e) => { console.error('Échec :', e.message); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
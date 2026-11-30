const prisma = require('../config/prisma');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.register = async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const { password } = req.body;

    if (!EMAIL_VALIDE.test(email)) {
        return res.status(400).json({ error: "Adresse e-mail invalide." });
    }
    if (typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({ error: "Le mot de passe doit contenir au moins 8 caractères." });
    }

    try {
        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) return res.status(400).json({ error: "Cet email est déjà utilisé." });

        const hashedPassword = await bcrypt.hash(password, 10);

        // Le rôle n'est JAMAIS lu dans la requête (n'importe qui pourrait s'attribuer le rôle de son choix).
        // L'inscription publique est réservée aux décideurs : le compte créé ici est donc un décideur.
        const newUser = await prisma.user.create({
            data: { email, password: hashedPassword, role: 'decider' },
        });
        res.status(201).json({ message: "Utilisateur créé avec succès !", id: newUser.id });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors de l'inscription." });
    }
};

exports.login = async (req, res) => {
    const saisi = String(req.body.email || '').trim();
    const { password } = req.body;

    try {
        // minuscules d'abord ; on essaie aussi l'adresse telle que saisie (comptes créés avant la normalisation)
        const user =
            (await prisma.user.findUnique({ where: { email: saisi.toLowerCase() } })) ||
            (await prisma.user.findUnique({ where: { email: saisi } }));

        // même message si l'e-mail est inconnu ou si le mot de passe est faux
        const valide = user && typeof password === 'string' && (await bcrypt.compare(password, user.password));
        if (!valide) return res.status(401).json({ error: "Email ou mot de passe incorrect." });

        const token = jwt.sign(
            { id: user.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        res.json({ token, role: user.role, email: user.email });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Erreur lors de la connexion." });
    }
};
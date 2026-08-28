const User = require('../models/User');
const { createClerkClient } = require('@clerk/backend');

const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

// Get all users from MongoDB
exports.getUsers = async (req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 });
        res.json(users);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// Create a new user (Clerk + MongoDB)
exports.createUser = async (req, res) => {
    const { email, password, name, role } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    try {
        // 1. Create user in Clerk
        const firstName = name ? name.split(' ')[0] : 'User';
        const lastName = name ? name.split(' ').slice(1).join(' ') : '';
        
        console.log(`Creating user in Clerk: ${email}`);
        const clerkUser = await clerkClient.users.createUser({
            emailAddress: [email],
            password: password,
            firstName: firstName,
            lastName: lastName || undefined,
        });

        // 2. Save user to MongoDB
        const newUser = new User({
            clerkId: clerkUser.id,
            email: email,
            name: name || `${firstName} ${lastName}`.trim(),
            role: role || 'user'
        });

        const savedUser = await newUser.save();
        res.json(savedUser);

    } catch (err) {
        console.error("Create User Error:", err.message);
        res.status(500).json({ message: 'Failed to create user', error: err.message });
    }
};

// Sync currently authenticated user to MongoDB
exports.syncUser = async (req, res) => {
    try {
        const { email, name, role, imageUrl } = req.body;
        const clerkId = req.user.id;

        const updateData = {
            clerkId: clerkId,
            lastLogin: new Date()
        };
        if (email) updateData.email = email;
        if (name) updateData.name = name;
        if (role) updateData.role = role;
        if (imageUrl) updateData.imageUrl = imageUrl;

        const user = await User.findOneAndUpdate(
            { clerkId: clerkId },
            { 
                $set: updateData,
                $setOnInsert: {
                    createdAt: new Date(),
                    role: role || 'user'
                }
            },
            { upsert: true, returnDocument: 'after' }
        );

        res.json(user);
    } catch (err) {
        console.error("Sync User Error:", err.message);
        res.status(500).json({ message: 'Failed to sync user', error: err.message });
    }
};

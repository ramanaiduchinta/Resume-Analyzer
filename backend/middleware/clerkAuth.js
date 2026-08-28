const { verifyToken, createClerkClient } = require('@clerk/backend');

let clerkClient;

const getClerkClient = (secretKey) => {
    if (!clerkClient) {
        clerkClient = createClerkClient({ secretKey });
    }
    return clerkClient;
};

const clerkAuth = async (req, res, next) => {
    try {
        const secretKey = process.env.CLERK_SECRET_KEY;

        // Allow bypass in test environment with special test headers
        if (process.env.NODE_ENV === 'test' && req.header('x-test-user-id')) {
            req.user = {
                id: req.header('x-test-user-id'),
                email: req.header('x-test-user-email') || 'test@example.com'
            };

            // Sync test user to DB
            try {
                const User = require('../models/User');
                await User.findOneAndUpdate(
                    { clerkId: req.user.id },
                    { 
                        clerkId: req.user.id,
                        email: req.user.email,
                        name: req.user.email.split('@')[0]
                    },
                    { upsert: true, returnDocument: 'after' }
                );
            } catch (dbErr) {
                console.error("Failed to sync test user to MongoDB in clerkAuth:", dbErr.message);
            }

            return next();
        }

        // Basic check for Secret Key
        if (!secretKey || secretKey === 'your_secret_key_here') {
            console.error('ERROR: Clerk Secret Key is missing or not configured in .env');
            return res.status(500).json({ message: 'Server configuration error: Missing Secret Key' });
        }

        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            console.log('Auth failed: No token provided');
            return res.status(401).json({ message: 'No token, authorization denied' });
        }

        // Verify the token using the top-level verifyToken function
        const sessionClaims = await verifyToken(token, { secretKey });

        if (!sessionClaims) {
            console.log('Auth failed: Invalid token claims');
            return res.status(401).json({ message: 'Token is not valid' });
        }

        let email = sessionClaims.email || '';
        let name = (sessionClaims.first_name || sessionClaims.last_name)
            ? `${sessionClaims.first_name || ''} ${sessionClaims.last_name || ''}`.trim()
            : '';

        // Fetch full profile from Clerk backend if email/name are not embedded in session JWT
        if (!email || !name) {
            try {
                const client = getClerkClient(secretKey);
                const clerkUser = await client.users.getUser(sessionClaims.sub);
                if (clerkUser) {
                    email = clerkUser.emailAddresses?.find(e => e.id === clerkUser.primaryEmailAddressId)?.emailAddress
                         || clerkUser.emailAddresses?.[0]?.emailAddress 
                         || email;
                    name = name || `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || clerkUser.username || '';
                }
            } catch (fetchErr) {
                console.warn("Clerk user detail lookup warning:", fetchErr.message);
            }
        }

        if (!email) {
            email = `${sessionClaims.sub}@clerk.user`;
        }
        if (!name) {
            name = email.includes('@') && !email.includes('@clerk.user') ? email.split('@')[0] : 'User';
        }

        req.user = {
            id: sessionClaims.sub,
            email: email,
            name: name
        };

        // Sync real authenticated user to DB
        try {
            const User = require('../models/User');
            await User.findOneAndUpdate(
                { clerkId: req.user.id },
                { 
                    $set: {
                        clerkId: req.user.id,
                        email: req.user.email,
                        name: req.user.name,
                        lastLogin: new Date()
                    },
                    $setOnInsert: {
                        role: 'user',
                        createdAt: new Date()
                    }
                },
                { upsert: true, returnDocument: 'after' }
            );
        } catch (dbErr) {
            console.error("Failed to sync user to MongoDB in clerkAuth:", dbErr.message);
        }

        next();
    } catch (err) {
        console.error('Clerk Auth Error:', err.message);
        res.status(401).json({ message: `Invalid token: ${err.message}` });
    }
};

module.exports = clerkAuth;



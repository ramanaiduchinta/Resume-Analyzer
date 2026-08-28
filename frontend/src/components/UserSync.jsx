import React, { useEffect, useRef } from 'react';
import { useUser, useAuth } from '@clerk/clerk-react';
import api from '../utils/api';

const UserSync = () => {
    const { user, isLoaded: isUserLoaded, isSignedIn } = useUser();
    const { getToken, isLoaded: isAuthLoaded } = useAuth();
    const syncedRef = useRef('');

    useEffect(() => {
        if (!isUserLoaded || !isAuthLoaded || !isSignedIn || !user) return;

        const currentKey = `${user.id}-${user.primaryEmailAddress?.emailAddress}-${user.fullName}`;
        if (syncedRef.current === currentKey) return;

        const syncUserToDB = async () => {
            try {
                const token = await getToken();
                if (!token) return;

                const email = user.primaryEmailAddress?.emailAddress || user.emailAddresses?.[0]?.emailAddress || '';
                const name = user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.username || 'User';
                const imageUrl = user.imageUrl || '';

                await api.post('/users/sync', {
                    email,
                    name,
                    imageUrl
                }, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                syncedRef.current = currentKey;
            } catch (err) {
                console.warn('User DB auto-sync notice:', err.message);
            }
        };

        syncUserToDB();
    }, [user, isUserLoaded, isAuthLoaded, isSignedIn, getToken]);

    return null;
};

export default UserSync;

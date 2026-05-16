"use client";

import { useState, useEffect } from 'react';
import { getCurrentUser } from '@/app/actions/auth-actions';
import { UserCredential } from '@/types/vehicle';

export function useCurrentUser() {
  const [user, setUser] = useState<UserCredential | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchUser() {
      try {
        const { user: currentUser } = await getCurrentUser();
        setUser(currentUser);
      } catch (error) {
        console.error('Failed to fetch current user:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchUser();
  }, []);

  return { user, loading };
}

// Made with Bob

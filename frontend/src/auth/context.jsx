import React, { createContext, useContext, useEffect, useState, useRef } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from './firebase'
import axios from 'axios'

const AuthContext = createContext()

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [profileExists, setProfileExists] = useState(false)
  const tokenCache = useRef({ token: null, fetchedAt: 0 })

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true)
      if (!firebaseUser) {
        setUser(null)
        setProfile(null)
        setProfileExists(false)
        setLoading(false)
        return
      }

      // Persist user
      setUser({ uid: firebaseUser.uid, email: firebaseUser.email })

      try {
        const token = await firebaseUser.getIdToken()
        // fetch profile using /users/me endpoint
        const res = await axios.get(`${import.meta.env.VITE_API_BASE || 'http://localhost:4000'}/users/me`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        setProfile(res.data)
        setProfileExists(true)
      } catch (err) {
        // If 404 then profile missing
        if (err.response && err.response.status === 404) {
          setProfile(null)
          setProfileExists(false)
        } else if (err.response && err.response.status === 401) {
          // Token expired or invalid, sign out
          console.error('Authentication error, signing out')
          await auth.signOut()
        } else {
          console.error('Error fetching profile', err.message)
          // Don't set profileExists to false on other errors, keep current state
        }
      }

      setLoading(false)
    })

    return () => unsub()
  }, [])

  const signOut = async () => {
    try {
      await auth.signOut()
    } catch (err) {
      console.error('Auth signOut error:', err)
    } finally {
      // clear local state immediately
      setUser(null)
      setProfile(null)
      setProfileExists(false)
    }
  }

  const getToken = async (forceRefresh = false) => {
    if (!user || !auth.currentUser) {
      throw new Error('No authenticated user')
    }

    const now = Date.now()
    // reuse cached token for 5 minutes
    if (!forceRefresh && tokenCache.current.token && (now - tokenCache.current.fetchedAt) < 5 * 60 * 1000) {
      return tokenCache.current.token
    }

    const tok = await auth.currentUser.getIdToken(forceRefresh)
    tokenCache.current = { token: tok, fetchedAt: Date.now() }
    return tok
  }

  const value = { user, loading, profile, profileExists, setProfile, setProfileExists, signOut, getToken }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

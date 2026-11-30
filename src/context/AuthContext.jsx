import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios.js";
import {
  clearUserData,
  restoreUserData,
  saveAndClearUserData,
  saveUserData,
} from "../api/axios.js";
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateFirebaseProfile,
  signOut,
} from "../firebase.js";
import { onAuthStateChanged } from "firebase/auth";

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(true);

  // Sync backend user from Firebase token
  const syncBackendUser = async (firebaseUser) => {
    const idToken = await firebaseUser.getIdToken();
    localStorage.setItem("token", idToken);

    // Check if this is a different user than before (or fresh login after logout)
    const previousUser = JSON.parse(localStorage.getItem("user") || "null");
    const prevEmail = previousUser?.email?.toLowerCase();
    const nextEmail = firebaseUser.email?.toLowerCase();

    if (prevEmail && prevEmail !== nextEmail) {
      saveUserData(prevEmail);
    }

    if (!prevEmail || prevEmail !== nextEmail) {
      if (!restoreUserData(nextEmail)) {
        clearUserData();
      }
    }

    try {
      // Try to login/register via Firebase-authenticated backend route
      const res = await api.post("/auth/firebase", {
        idToken,
        name: firebaseUser.displayName || firebaseUser.email.split("@")[0],
        email: firebaseUser.email,
        avatar: firebaseUser.photoURL || "",
      });
      const backendUser = res.data.user;
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(backendUser));
      setUser(backendUser);
      return backendUser;
    } catch (err) {
      // If backend is unavailable, use Firebase user data directly (offline mode)
      const localUser = {
        _id: firebaseUser.uid,
        name: firebaseUser.displayName || firebaseUser.email.split("@")[0],
        email: firebaseUser.email,
        avatar: firebaseUser.photoURL
          || (firebaseUser.displayName
            ? firebaseUser.displayName.charAt(0).toUpperCase()
            : "U"),
        morningMotivation: true,
      };
      localStorage.setItem("user", JSON.stringify(localUser));
      setUser(localUser);
      return localUser;
    }
  };

  // Listen for Firebase auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        await syncBackendUser(firebaseUser);
      } else {
        // No Firebase user — check if there's a legacy JWT session
        const token = localStorage.getItem("token");
        if (!token) {
          setUser(null);
          setLoading(false);
          return;
        }
        try {
          const res = await api.get("/auth/me");
          setUser(res.data.user);
          localStorage.setItem("user", JSON.stringify(res.data.user));
        } catch {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setUser(null);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Email/password login via Firebase
  const login = async (email, password) => {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    return syncBackendUser(credential.user);
  };

  // Email/password registration via Firebase
  const register = async (name, email, password) => {
    const credential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );
    // Set display name on Firebase profile
    await updateFirebaseProfile(credential.user, { displayName: name });
    return syncBackendUser(credential.user);
  };

  // Google sign-in
  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    return syncBackendUser(result.user);
  };

  // Logout
  const logout = async () => {
    saveAndClearUserData();
    await signOut(auth);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  const updateUser = (u) => {
    setUser(u);
    localStorage.setItem("user", JSON.stringify(u));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

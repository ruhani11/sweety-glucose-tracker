import {
  useState,
  useEffect,
  useCallback,
} from "react";

import { AuthContext } from "./AuthContext";
import api from "../api/client";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(
    Boolean(sessionStorage.getItem("sweety_token"))
  );

  const logout = useCallback(() => {
    sessionStorage.removeItem("sweety_token");
    setUser(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem("sweety_token");
    let active = true;

    if (token) {
      api
        .get("/auth/me")
        .then(({ data }) => {
          if (active) setUser(data.user);
        })
        .catch(() => {
          if (active) logout();
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    window.addEventListener("sweety:unauthorized", logout);

    return () => {
      active = false;

      window.removeEventListener(
        "sweety:unauthorized",
        logout
      );
    };
  }, [logout]);

  async function login(email, password) {
    const { data } = await api.post("/auth/login", {
      email,
      password,
    });

    sessionStorage.setItem("sweety_token", data.token);
    setUser(data.user);

    return data.user;
  }

  async function register(name, email, password) {
    const { data } = await api.post("/auth/register", {
      name,
      email,
      password,
    });

    return data;
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { api, type MobileUser } from "./api";
import type { Locale } from "./copy";
import type { Role } from "./nav";

type Session = {
  ready: boolean;
  locale: Locale;
  role: Role | null;
  onboarded: boolean;
  token: string | null;
  user: MobileUser | null;
  setLocale: (locale: Locale) => void;
  setRole: (role: Role) => void;
  finishOnboarding: () => void;
  signIn: (token: string, user: MobileUser) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
};

const Ctx = createContext<Session | null>(null);

async function readToken() {
  if (Platform.OS === "web") return AsyncStorage.getItem("pv_token");
  return SecureStore.getItemAsync("pv_token");
}

async function writeToken(token: string | null) {
  if (Platform.OS === "web") {
    if (token) await AsyncStorage.setItem("pv_token", token);
    else await AsyncStorage.removeItem("pv_token");
    return;
  }
  if (token) await SecureStore.setItemAsync("pv_token", token);
  else await SecureStore.deleteItemAsync("pv_token");
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [locale, setLocaleState] = useState<Locale>("fa");
  const [role, setRoleState] = useState<Role | null>(null);
  const [onboarded, setOnboarded] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<MobileUser | null>(null);

  useEffect(() => {
    (async () => {
      const [savedLocale, savedRole, savedOnboard, savedToken] = await Promise.all([
        AsyncStorage.getItem("pv_locale"),
        AsyncStorage.getItem("pv_role"),
        AsyncStorage.getItem("pv_onboarded"),
        readToken(),
      ]);
      if (savedLocale === "en" || savedLocale === "fa") setLocaleState(savedLocale);
      if (savedRole === "pharmacy" || savedRole === "industry" || savedRole === "academia" || savedRole === "enthusiast") setRoleState(savedRole);
      if (savedOnboard === "1") setOnboarded(true);
      if (savedToken) {
        setToken(savedToken);
        try {
          const me = await api.me(savedToken);
          setUser(me.user);
        } catch {
          await writeToken(null);
          setToken(null);
        }
      }
      setReady(true);
    })();
  }, []);

  const value = useMemo<Session>(() => ({
    ready, locale, role, onboarded, token, user,
    setLocale: (next) => {
      setLocaleState(next);
      void AsyncStorage.setItem("pv_locale", next);
    },
    setRole: (next) => {
      setRoleState(next);
      void AsyncStorage.setItem("pv_role", next);
    },
    finishOnboarding: () => {
      setOnboarded(true);
      void AsyncStorage.setItem("pv_onboarded", "1");
    },
    signIn: async (nextToken, nextUser) => {
      await writeToken(nextToken);
      setToken(nextToken);
      setUser(nextUser);
    },
    signOut: async () => {
      if (token) await api.logout(token).catch(() => undefined);
      await writeToken(null);
      setToken(null);
      setUser(null);
    },
    refresh: async () => {
      if (!token) return;
      const me = await api.me(token);
      setUser(me.user);
    },
  }), [ready, locale, role, onboarded, token, user]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const value = useContext(Ctx);
  if (!value) throw new Error("session");
  return value;
}

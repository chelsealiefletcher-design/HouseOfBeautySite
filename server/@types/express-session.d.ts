import { DevUser } from "../devAuth";

declare module 'express-session' {
  interface SessionData {
    devUser?: DevUser | null;
  }
}
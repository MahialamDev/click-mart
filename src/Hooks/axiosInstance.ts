import axios from "axios";

const serverOrigin =
  process.env.APP_URL ??
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");

const axiosInstance = axios.create({
  baseURL: typeof window === "undefined" ? `${serverOrigin}/api` : "/api",
  withCredentials: true,
});

export default axiosInstance;
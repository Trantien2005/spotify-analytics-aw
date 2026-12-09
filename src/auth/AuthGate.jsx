
import {
  useEffect,
  useState,
  cloneElement,
  isValidElement,
} from "react";

import {
  getCurrentUser,
  fetchAuthSession,
  fetchUserAttributes,
  signInWithRedirect,
  signOut,
} from "aws-amplify/auth";

import { Hub } from "aws-amplify/utils";

export default function AuthGate({ children }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [role, setRole] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function checkAuth() {
      try {
        const currentUser = await getCurrentUser();
        const session = await fetchAuthSession();

        // Lấy email từ ID Token trước.
        // Nếu thiếu, thử lấy từ Cognito user attributes.
        let email =
          session.tokens?.idToken?.payload?.email || "";

        if (!email) {
          try {
            const attributes = await fetchUserAttributes();
            email = attributes.email || "";
          } catch (attributeError) {
            console.warn(
              "Không lấy được email từ Cognito:",
              attributeError
            );
          }
        }

        if (!active) return;

        // Lấy nhóm Admin / Analyst từ Access Token.
        const groups =
          session.tokens?.accessToken?.payload?.[
            "cognito:groups"
          ] || [];

        let userRole = "Unknown";

        if (groups.includes("Admin")) {
          userRole = "Admin";
        } else if (groups.includes("Analyst")) {
          userRole = "Analyst";
        }

        setUser({
          ...currentUser,
          displayName: email || "Spotify User",
        });

        setRole(userRole);
        setError("");
      } catch (authError) {
        console.warn(
          "Chưa có phiên đăng nhập Cognito:",
          authError
        );

        if (active) {
          setUser(null);
          setRole("");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    const unsubscribe = Hub.listen("auth", ({ payload }) => {
      switch (payload.event) {
        case "signedIn":
        case "signInWithRedirect":
          checkAuth();
          break;

        case "signedOut":
          setUser(null);
          setRole("");
          setError("");
          setLoading(false);
          break;

        case "signInWithRedirect_failure":
          setError(
            "Đăng nhập Cognito thất bại. Vui lòng thử lại."
          );
          setLoading(false);
          break;

        default:
          break;
      }
    });

    checkAuth();

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function handleLogin() {
    setError("");

    try {
      await signInWithRedirect();
    } catch (loginError) {
      console.error("Cognito login error:", loginError);
      setError("Không thể mở trang đăng nhập Cognito.");
    }
  }

  async function handleLogout() {
    setError("");

    try {
      await signOut();
    } catch (logoutError) {
      console.error("Cognito logout error:", logoutError);
      setError("Đăng xuất thất bại. Vui lòng thử lại.");
    }
  }

  // Đang kiểm tra phiên đăng nhập
  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.loadingBox}>
          <div style={styles.logo}>♫</div>
          <h2>Spotify Analytics</h2>
          <p>Đang kiểm tra phiên đăng nhập...</p>
        </div>
      </div>
    );
  }

  // Chưa đăng nhập
  if (!user) {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <div style={styles.logo}>♫</div>

          <h1 style={styles.title}>
            Spotify Analytics
          </h1>

          <p style={styles.subtitle}>
            Event-Driven Analytics & AI Insights
          </p>

          <p style={styles.description}>
            Đăng nhập để truy cập hệ thống phân tích
            dữ liệu Spotify.
          </p>

          <button
            type="button"
            style={styles.button}
            onClick={handleLogin}
          >
            Đăng nhập với Amazon Cognito
          </button>

          {error && (
            <p role="alert" style={styles.error}>
              {error}
            </p>
          )}
        </div>
      </div>
    );
  }

  // Đã đăng nhập
  return (
    <>
      <div style={styles.toolbar}>
        <div style={styles.userInfo}>
          <div style={styles.avatar}>
            {role === "Admin" ? "A" : "U"}
          </div>

          <div style={styles.userDetails}>
            <strong style={styles.email}>
              {user.displayName}
            </strong>

            <span style={styles.role}>
              {role}
            </span>
          </div>
        </div>

        <button
          type="button"
          style={styles.logout}
          onClick={handleLogout}
        >
          Đăng xuất
        </button>
      </div>

      {error && (
        <p role="alert" style={styles.errorBanner}>
          {error}
        </p>
      )}

      {isValidElement(children)
        ? cloneElement(children, {
            role,
            userEmail: user.displayName,
          })
        : children}
    </>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#080f0c",
    color: "#ffffff",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontFamily: "Inter, Arial, sans-serif",
    padding: 20,
  },

  card: {
    width: "100%",
    maxWidth: 440,
    background: "#15241c",
    border: "1px solid #2a4b35",
    borderRadius: 20,
    padding: 40,
    textAlign: "center",
    boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
  },

  loadingBox: {
    textAlign: "center",
    color: "#ffffff",
  },

  logo: {
    fontSize: 56,
    color: "#1ed760",
    marginBottom: 12,
  },

  title: {
    fontSize: 28,
    fontWeight: 800,
    color: "#ffffff",
    marginBottom: 10,
  },

  subtitle: {
    fontSize: 14,
    color: "#1ed760",
    marginBottom: 22,
  },

  description: {
    color: "#a9b9af",
    fontSize: 14,
    lineHeight: 1.7,
    marginBottom: 28,
  },

  button: {
    width: "100%",
    background: "#1ed760",
    color: "#08120b",
    padding: "14px 20px",
    border: "none",
    borderRadius: 10,
    fontWeight: 700,
    fontSize: 14,
    cursor: "pointer",
  },

  toolbar: {
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 20,
    padding: "10px 24px",
    background: "#102017",
    color: "#ffffff",
    borderBottom: "1px solid #244335",
    fontFamily: "Inter, Arial, sans-serif",
  },

  userInfo: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
  },

  avatar: {
    width: 34,
    height: 34,
    borderRadius: "50%",
    background: "#1ed760",
    color: "#08120b",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 800,
    flexShrink: 0,
  },

  userDetails: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
    minWidth: 0,
  },

  email: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: 600,
    maxWidth: 240,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },

  role: {
    color: "#1ed760",
    fontSize: 11,
    fontWeight: 700,
  },

  logout: {
    background: "transparent",
    color: "#1ed760",
    border: "1px solid #1ed760",
    borderRadius: 8,
    padding: "8px 14px",
    cursor: "pointer",
    flexShrink: 0,
  },

  error: {
    color: "#ff9999",
    fontSize: 13,
    marginTop: 16,
  },

  errorBanner: {
    background: "#391b1b",
    color: "#ffaaaa",
    padding: "12px 20px",
    margin: 0,
    textAlign: "center",
  },
};

"use client";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function AdminPanel({ currentUserId }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadUsers() {
    setLoading(true);
    const { data, error } = await supabase.rpc("admin_list_users");
    if (error) {
      console.error("Admin kullanıcıları yüklenemedi:", error);
      setMessage("Kullanıcılar yüklenemedi. Admin migration'ını kontrol edin.");
    } else {
      setUsers(data ?? []);
      setMessage("");
    }
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function fetchUsers() {
      const { data, error } = await supabase.rpc("admin_list_users");
      if (!active) return;
      if (error) {
        console.error("Admin kullanıcıları yüklenemedi:", error);
        setMessage("Kullanıcılar yüklenemedi. Admin migration'ını kontrol edin.");
      } else {
        setUsers(data ?? []);
      }
      setLoading(false);
    }

    void fetchUsers();
    return () => {
      active = false;
    };
  }, []);

  async function updateUser(rpcName, userId, enabled) {
    setMessage("Değişiklik kaydediliyor...");
    const { error } = await supabase.rpc(rpcName, {
      target_user_id: userId,
      enabled,
    });
    if (error) {
      console.error("Admin kullanıcı işlemi başarısız:", error);
      setMessage("Değişiklik kaydedilemedi.");
      return;
    }
    setMessage("Değişiklik kaydedildi.");
    await loadUsers();
  }

  return (
    <section className="drawer-section admin-section">
      <h3>Admin paneli</h3>
      <p>Kullanıcı kotasını ve uygulama erişimini yönet.</p>
      <button type="button" className="tool-button" onClick={loadUsers} disabled={loading}>
        {loading ? "Yükleniyor..." : "Listeyi yenile"}
      </button>
      {message && <p className="drawer-message" role="status">{message}</p>}
      {!loading && users.length === 0 && <p>Kullanıcı bulunamadı.</p>}
      <ul className="admin-user-list">
        {users.map((user) => (
          <li key={user.user_id} className="admin-user">
            <div className="admin-user-summary">
              <strong>{user.email || "E-posta yok"}</strong>
              <span>
                {user.saved_count} kayıt · {user.zip_count} ZIP ·{" "}
                {(Number(user.zip_bytes || 0) / 1024 ** 2).toFixed(1)} MB
              </span>
              <span className={user.is_banned ? "admin-status is-banned" : "admin-status"}>
                {user.is_banned ? "Uygulama erişimi engelli" : "Erişebilir"}
                {user.is_unlimited ? " · Sınırsız kayıt" : " · 15 kayıt"}
              </span>
            </div>
            <div className="admin-user-actions">
              <button
                type="button"
                className="tool-button"
                disabled={user.user_id === currentUserId}
                onClick={() => updateUser(
                  "admin_set_user_unlimited",
                  user.user_id,
                  !user.is_unlimited
                )}
              >
                {user.is_unlimited ? "Kotayı 15 yap" : "Sınırsız yap"}
              </button>
              <button
                type="button"
                className={user.is_banned ? "tool-button" : "tool-button delete-button"}
                disabled={user.user_id === currentUserId}
                onClick={() => {
                  if (user.is_banned || window.confirm(`${user.email || "Bu kullanıcı"} için uygulama erişimini engelle?`)) {
                    updateUser("admin_set_user_banned", user.user_id, !user.is_banned);
                  }
                }}
              >
                {user.is_banned ? "Engeli kaldır" : "Uygulamadan engelle"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

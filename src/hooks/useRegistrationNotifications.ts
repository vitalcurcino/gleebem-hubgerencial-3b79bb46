import { useEffect, useRef, useCallback } from "react";
import { supabase } from "../integrations/supabase/client";
import { toast } from "sonner";

const NOTIFICATION_SOUND_URL = "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdH2JkZqTi4J8eX+GjpKOh4F8e3+FipCMhoB7eX6EiY6KhH97e3+EiY2JhH97e3+EiY2JhH97e32DiY2Jg397e32DiI2Ig397e32CiIyIg357e32CiIyIg357e3yCh4yIg357e3yCh4uHgn17e3yCh4uHgn17enuBhouHgn16enuBhouHgn16enuBhouGgX16enuBhYuGgX16enuBhYqGgX16enqAhYqGgX16";

let notificationPermissionRequested = false;

export function useRegistrationNotifications(enabled: boolean) {
  const originalTitle = useRef(document.title);
  const pendingCount = useRef(0);
  const blinkInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const playSound = useCallback(() => {
    try {
      const audio = new Audio(NOTIFICATION_SOUND_URL);
      audio.volume = 0.5;
      audio.play().catch(() => {});
    } catch {}
  }, []);

  const showBrowserNotification = useCallback((name: string, company: string) => {
    if (Notification.permission === "granted") {
      new Notification("Novo cadastro de vida", {
        body: `${name || "ImportaÃƒÂ§ÃƒÂ£o"} Ã¢â‚¬â€ ${company || "Sem empresa"}`,
        icon: "/pwa-192x192.png",
        tag: "new-registration",
      });
    }
  }, []);

  const startTitleBlink = useCallback(() => {
    if (blinkInterval.current) return;
    let show = true;
    blinkInterval.current = setInterval(() => {
      document.title = show
        ? `(${pendingCount.current}) Novo cadastro!`
        : originalTitle.current;
      show = !show;
    }, 1000);
  }, []);

  const stopTitleBlink = useCallback(() => {
    if (blinkInterval.current) {
      clearInterval(blinkInterval.current);
      blinkInterval.current = null;
    }
    document.title = originalTitle.current;
  }, []);

  // Request notification permission on mount
  useEffect(() => {
    if (!enabled || notificationPermissionRequested) return;
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
      notificationPermissionRequested = true;
    }
  }, [enabled]);

  // Stop blink when user focuses the tab
  useEffect(() => {
    if (!enabled) return;
    const handleFocus = () => {
      pendingCount.current = 0;
      stopTitleBlink();
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [enabled, stopTitleBlink]);

  // Subscribe to realtime inserts
  useEffect(() => {
    if (!enabled) return;

    const channel = supabase
      .channel("vida-registrations-notifications")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "vida_registrations",
        },
        (payload) => {
          const reg = payload.new as any;
          const name = reg.registration_type === "importacao"
            ? "ImportaÃƒÂ§ÃƒÂ£o por planilha"
            : reg.full_name || "Novo cadastro";
          const company = reg.company_name || "";

          // 1. Toast on screen
          toast.info(`Ã°Å¸â€œâ€¹ ${name}`, {
            description: company ? `Empresa: ${company}` : "Novo cadastro recebido",
            duration: 8000,
          });

          // 2. Sound
          playSound();

          // 3. Browser notification
          showBrowserNotification(name, company);

          // 4. Title badge blink
          if (document.hidden) {
            pendingCount.current += 1;
            startTitleBlink();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      stopTitleBlink();
    };
  }, [enabled, playSound, showBrowserNotification, startTitleBlink, stopTitleBlink]);
}

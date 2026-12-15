"use client";

import { useEffect, useRef } from "react";
import { Locale, RobotItem } from "@/config/site";
import { pickText, tLocale, toSimplified } from "@/utils/zhConvert";

interface RobotSpecDialogProps {
  robot: RobotItem | null;
  locale: Locale;
  isSelected: boolean;
  onClose: () => void;
  onToggleSelect: (robotId: string) => void;
}

export function RobotSpecDialog({
  robot,
  locale,
  isSelected,
  onClose,
  onToggleSelect,
}: RobotSpecDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (robot) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [robot]);

  // Fallback for browsers without native <dialog closedby="any"> support (Modern Web Guidance)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof HTMLDialogElement === "undefined") return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const closedByProps = { closedby: "any" } as Record<string, string>;

  return (
    <dialog
      ref={dialogRef}
      className="spec-dialog"
      aria-labelledby="robot-spec-dialog-title"
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
        onClose();
      }}
      {...closedByProps}
    >
      {robot && (
        <>
          <div className="dialog-head">
            <div>
              <div className="mono" style={{ fontSize: "0.74rem", color: "var(--blue)" }}>
                {pickText(robot.category, locale)}
              </div>
              <h1 id="robot-spec-dialog-title" className="dialog-title">
                {locale === "en" ? robot.name : locale === "zh-cn" ? toSimplified(robot.zhName) : robot.zhName}
              </h1>
            </div>
            <form method="dialog">
              <button
                type="submit"
                className="btn btn-outline btn-sm"
                aria-label={tLocale(locale, "Close specification dialog", "關閉規格視窗")}
              >
                {tLocale(locale, "Close", "關閉")}
              </button>
            </form>
          </div>

          <div className="dialog-body">
            <div className={`dialog-photo-stage ${robot.detailImage ? "dialog-photo-pair" : ""}`}>
              <img src={robot.image} alt={pickText(robot.imageAlt, locale)} className="dialog-main-photo" />
              {robot.detailImage && (
                <figure className="dialog-detail-card">
                  <img
                    src={robot.detailImage}
                    alt={robot.detailImageAlt ? pickText(robot.detailImageAlt, locale) : pickText(robot.imageAlt, locale)}
                  />
                  {robot.detailCaption && (
                    <figcaption className="mono">{pickText(robot.detailCaption, locale)}</figcaption>
                  )}
                </figure>
              )}
            </div>

            <table className="spec-table">
              <tbody>
                {robot.specs.map((spec, idx) => (
                  <tr key={idx}>
                    <th scope="row">{pickText(spec.label, locale)}</th>
                    <td>{pickText(spec.value, locale)}</td>
                  </tr>
                ))}
                <tr>
                  <th scope="row">{tLocale(locale, "Quotation", "報價方式")}</th>
                  <td className="mono">
                    {robot.status === "developing"
                      ? tLocale(locale, "Developing · Waitlist open", "開發中 · 歡迎早鳥查詢")
                      : tLocale(locale, "Custom quote upon inquiry", "按活動需求度身報價")}
                  </td>
                </tr>
                {robot.docsUrl && (
                  <tr>
                    <th scope="row">{tLocale(locale, "Platform Docs", "官方技術文件")}</th>
                    <td>
                      <a
                        href={robot.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "var(--blue)", fontWeight: 600 }}
                      >
                        {robot.docsUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")} ↗
                      </a>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="dialog-foot">
            <span className="mono" style={{ fontSize: "0.78rem", color: "var(--ink-muted)" }}>
              {robot.telemetry.dof} · {robot.telemetry.footprint}
            </span>
            {robot.status === "developing" ? (
              <span className="picker-dev-pill mono">
                <span className="dev-pulse-dot" aria-hidden="true" />
                {tLocale(locale, "Developing", "開發中")}
              </span>
            ) : (
              <button
                type="button"
                className={isSelected ? "btn btn-outline btn-sm" : "btn btn-primary btn-sm"}
                autoFocus
                onClick={() => {
                  onToggleSelect(robot.id);
                  dialogRef.current?.close();
                }}
              >
                {isSelected
                  ? tLocale(locale, "Selected ✓", "已選 ✓")
                  : tLocale(locale, "+ Select", "+ 選擇")}
              </button>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}

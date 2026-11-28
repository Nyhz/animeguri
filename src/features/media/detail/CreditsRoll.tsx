import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import type { StaffInMedia } from "@/catalog/types";

/**
 * Staff como los créditos de un ending: cargo a la izquierda, nombre a la derecha, centrado sobre
 * un eje. Agrupa a la misma persona con varios cargos.
 */
export function CreditsRoll({ items }: { items: StaffInMedia[] }) {
  const byPerson = new Map<number, { staff: StaffInMedia["staff"]; roles: string[] }>();
  for (const s of items) {
    const current = byPerson.get(s.staff.id);
    if (current) current.roles.push(s.role);
    else byPerson.set(s.staff.id, { staff: s.staff, roles: [s.role] });
  }

  return (
    <div className="relative overflow-hidden rounded-3xl bg-ink-deep px-8 py-12">
      <span
        aria-hidden
        className="screentone screentone-fade absolute inset-0 text-paper opacity-10"
      />
      <ul className="relative mx-auto max-w-3xl space-y-4">
        {[...byPerson.values()].map(({ staff, roles }, i) => (
          <motion.li
            key={staff.id}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-20px" }}
            transition={{ duration: 0.5, ease: "easeOut", delay: (i % 4) * 0.05 }}
            className="grid grid-cols-[1fr_auto_1fr] items-center gap-5"
          >
            <span className="text-right text-sm text-paper-muted">{roles.join(", ")}</span>
            <span aria-hidden className="size-1 rounded-full bg-[var(--accent)]" />
            <Link
              to="/staff/$id"
              params={{ id: staff.id }}
              className="group flex items-center gap-3 font-bold outline-none"
            >
              {staff.imageUrl ? (
                <img
                  src={staff.imageUrl}
                  alt=""
                  loading="lazy"
                  className="size-9 rounded-full object-cover grayscale transition group-hover:grayscale-0 group-focus-visible:grayscale-0"
                />
              ) : (
                <span className="font-display grid size-9 place-items-center rounded-full bg-ink-raised text-xs text-paper-muted">
                  {staff.name.slice(0, 1)}
                </span>
              )}
              <span className="group-hover:text-[var(--accent)] group-focus-visible:text-[var(--accent)]">
                {staff.name}
              </span>
            </Link>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

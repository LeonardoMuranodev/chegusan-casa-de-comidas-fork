import BranchesShell from "./BranchesShell";
import { formatBranchAddress, formatSchedule } from "../../utils/format";
import { usePublicBranches } from "../../services/branches";
import type { Branch } from "../../types/branch";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80";

const TEXT_SHADOW = "drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]";
const TEXT_SHADOW_SOFT = "drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]";

export default function BranchesSection() {
  const { data, isLoading, isError } = usePublicBranches({
    isActive: true,
    limit: 20,
  });
  const branches: Branch[] = [...(data?.data ?? [])]
    .sort((a, b) => {
      const diff =
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    })
    .slice(0, 4);

  if (isLoading) {
    return (
      <BranchesShell>
        <div
          className="grid grid-cols-1 lg:grid-cols-4 lg:grid-rows-2 gap-3 sm:gap-4 mt-6 lg:h-[520px]"
          aria-hidden="true"
        >
          <div className="min-h-[200px] lg:min-h-0 lg:col-span-2 lg:row-span-2 rounded-28 bg-white/5 border border-white/10 animate-pulse motion-reduce:animate-none" />
          <div className="min-h-[200px] lg:min-h-0 lg:col-span-2 rounded-20 bg-white/5 border border-white/10 animate-pulse motion-reduce:animate-none" />
          <div className="min-h-[200px] lg:min-h-0 rounded-20 bg-white/5 border border-white/10 animate-pulse motion-reduce:animate-none" />
          <div className="min-h-[200px] lg:min-h-0 rounded-20 bg-white/5 border border-white/10 animate-pulse motion-reduce:animate-none" />
        </div>
      </BranchesShell>
    );
  }

  if (isError) {
    return (
      <BranchesShell message="No se pudieron cargar las sucursales. Intentá nuevamente más tarde." />
    );
  }

  if (branches.length === 0) {
    return (
      <BranchesShell message="No hay sucursales activas por el momento." />
    );
  }

  const [featured, wide, ...smalls] = branches;

  return (
    <BranchesShell>
      <div className="grid grid-cols-1 lg:grid-cols-4 lg:grid-rows-2 gap-3 sm:gap-4 mt-6 lg:h-[520px]">
        {/* Destacada */}
        <article
          className={`group relative min-h-[200px] lg:min-h-0 lg:row-span-2 overflow-hidden rounded-28 border border-white/10 ${
            wide ? "lg:col-span-2" : "lg:col-span-4"
          }`}
        >
          <img
            src={featured.imageUrl || FALLBACK_IMAGE}
            alt={`Sucursal ${featured.name}`}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/55 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
            <h3
              className={`font-display font-extrabold text-2xl sm:text-[32px] leading-none text-cream wrap-break-word ${TEXT_SHADOW}`}
            >
              {featured.name}
            </h3>
            <p
              className={`text-[14px] sm:text-[15px] font-medium text-white mt-2 ${TEXT_SHADOW_SOFT}`}
            >
              {formatBranchAddress(featured)}
            </p>
            <p
              className={`text-[13px] font-medium text-white/85 mt-1 font-mono ${TEXT_SHADOW_SOFT}`}
            >
              {formatSchedule(featured)}
            </p>
          </div>
        </article>

        {/* Secundaria ancha */}
        {wide && (
          <article
            className={`group relative min-h-[200px] lg:min-h-0 lg:col-span-2 overflow-hidden rounded-20 border border-white/10 ${
              smalls.length === 0 ? "lg:row-span-2" : ""
            }`}
          >
            <img
              src={wide.imageUrl || FALLBACK_IMAGE}
              alt={`Sucursal ${wide.name}`}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
            <div className="absolute inset-0 bg-linear-to-r from-black/95 via-black/55 to-transparent" />
            <div className="absolute inset-y-0 left-0 flex flex-col justify-end p-5">
              <h3
                className={`font-display font-bold text-[24px] text-cream wrap-break-word ${TEXT_SHADOW}`}
              >
                {wide.name}
              </h3>
              <p
                className={`text-[14px] font-medium text-white/90 mt-1 ${TEXT_SHADOW_SOFT}`}
              >
                {formatBranchAddress(wide)}
              </p>
              <p
                className={`text-[13px] font-medium text-white/75 mt-1 font-mono ${TEXT_SHADOW_SOFT}`}
              >
                {formatSchedule(wide)}
              </p>
            </div>
          </article>
        )}

        {/* Dos chicas */}
        {smalls.map((branch) => (
          <article
            key={branch.id}
            className={`group relative min-h-[200px] lg:min-h-0 overflow-hidden rounded-20 border border-white/10 ${
              smalls.length === 1 ? "lg:col-span-2" : ""
            }`}
          >
            <img
              src={branch.imageUrl || FALLBACK_IMAGE}
              alt={`Sucursal ${branch.name}`}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/95 via-black/55 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <h3
                className={`font-display font-bold text-[24px] text-cream wrap-break-word ${TEXT_SHADOW}`}
              >
                {branch.name}
              </h3>
              <p
                className={`text-[14px] font-medium text-white/90 mt-1 ${TEXT_SHADOW_SOFT}`}
              >
                {formatBranchAddress(branch)}
              </p>
              <p
                className={`text-[13px] font-medium text-white/75 mt-1 font-mono ${TEXT_SHADOW_SOFT}`}
              >
                {formatSchedule(branch)}
              </p>
            </div>
          </article>
        ))}
      </div>
    </BranchesShell>
  );
}

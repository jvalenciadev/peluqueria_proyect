import { AtelierNavbar } from '@/shared/layouts/atelier-navbar';

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F6F2EA] text-[#181411]">
      <AtelierNavbar />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-[#D9CFC0] bg-[#EFE9DD] py-8 text-xs text-[#5E554B]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-display text-lg font-semibold text-[#181411]">
              Atelier Barbería &amp; Estética
            </p>
            <p className="mt-0.5">
              Turnos virtuales en tiempo real, reservas, POS y fidelidad nacional.
            </p>
          </div>
          <div className="flex items-center gap-6">
            <a href="/explorar" className="hover:text-[#181411]">
              Directorio cercano
            </a>
            <a href="/login" className="hover:text-[#181411]">
              Acceso Barberías
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

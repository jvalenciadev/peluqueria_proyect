import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BarberTicketPass } from '../ticket-pass';
import { ServiceLedger } from '../service-ledger';
import { LoyaltyPunchCard } from '../loyalty-punch-card';

describe('Atelier UI Components', () => {
  it('renders BarberTicketPass with ticket number, status, and tabular ETA', () => {
    render(
      <BarberTicketPass
        numeroTicket="Q19-2"
        estado="LLAMADO"
        posicionCola={2}
        etaMinutos={15}
        barberoNombre="Mateo Royal"
        clienteNombre="Cliente 1"
        precioTotal={50}
      />,
    );

    expect(screen.getByText('Q19-2')).toBeInTheDocument();
    expect(screen.getByText('Llamado a silla')).toBeInTheDocument();
    expect(screen.getByText('ETA 15 min')).toBeInTheDocument();
    expect(screen.getByText('Posición #2')).toBeInTheDocument();
    expect(screen.getByText('Bs 50.00')).toBeInTheDocument();
  });

  it('renders ServiceLedger and handles item toggle', () => {
    const onToggle = vi.fn();
    render(
      <ServiceLedger
        items={[
          {
            id: 'srv-1',
            nombre: 'Corte Degradado VIP',
            duracionMin: 40,
            precio: 65,
          },
        ]}
        selectedIds={[]}
        onToggle={onToggle}
      />,
    );

    const row = screen.getByRole('button');
    expect(screen.getByText('Corte Degradado VIP')).toBeInTheDocument();
    expect(screen.getByText('Bs 65.00')).toBeInTheDocument();
    fireEvent.click(row);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('renders LoyaltyPunchCard with remaining count', () => {
    render(<LoyaltyPunchCard completedCount={11} target={15} />);
    expect(screen.getByText('11/15')).toBeInTheDocument();
    expect(
      screen.getByText(/Te faltan 4 visitas completadas/i),
    ).toBeInTheDocument();
  });
});

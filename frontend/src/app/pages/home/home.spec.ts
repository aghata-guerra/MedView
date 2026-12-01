import { queueFor } from './home';
import { PatientWithLatestTriage, RiskLevel, Triage } from '../../core/models';

function item(id: number, level: RiskLevel | null, triagedAt = '2026-12-01T09:00:00'): PatientWithLatestTriage {
  const patient = {
    id,
    name: `P${id}`,
    birthDate: '1960-01-01',
    address: { street: '', city: '', state: '' },
    transferredFromAnotherHospital: false,
  };
  return { patient, latest: { riskLevel: level, triagedAt } as Triage };
}

const today = '2026-12-01';
const ids = (list: PatientWithLatestTriage[]) => list.map((x) => x.patient.id);

describe('queueFor (dashboard priority queue)', () => {
  it('shows at most 6 classified patients when no level is selected', () => {
    const list = [1, 2, 3, 4, 5, 6, 7, 8].map((id) => item(id, 'LOW'));
    expect(queueFor([item(99, null), ...list], null, today).length).toBe(6);
  });

  it('with a level, shows everyone triaged today with it, with no limit', () => {
    const list = [1, 2, 3, 4, 5, 6, 7, 8].map((id) => item(id, 'HIGH'));
    expect(queueFor(list, 'HIGH', today).length).toBe(8);
  });

  it('ignores other levels and latest triages from other days', () => {
    const list = [
      item(1, 'CRITICAL'),
      item(2, 'HIGH'),
      item(3, 'CRITICAL', '2026-11-30T18:00:00'),
      item(4, 'CRITICAL'),
    ];
    expect(ids(queueFor(list, 'CRITICAL', today))).toEqual([1, 4]);
  });

  it('returns an empty list when nobody matches', () => {
    expect(queueFor([item(1, 'LOW')], 'CRITICAL', today)).toEqual([]);
  });
});

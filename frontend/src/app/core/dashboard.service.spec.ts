import { byPriority } from './dashboard.service';
import { PatientWithLatestTriage, RiskLevel, Triage } from './models';

function item(name: string, level?: RiskLevel | null, score = 0): PatientWithLatestTriage {
  const patient = { id: 1, name, birthDate: '1960-01-01', address: { street: '', city: '', state: '' }, transferredFromAnotherHospital: false };
  if (level === undefined) return { patient, latest: null }; // never triaged
  const latest = { riskLevel: level, riskScore: level ? score : null } as Triage;
  return { patient, latest };
}

const order = (list: PatientWithLatestTriage[]) => [...list].sort(byPriority).map((x) => x.patient.name);

describe('byPriority', () => {
  it('puts the most severe level first', () => {
    expect(order([item('Ana', 'LOW'), item('Bia', 'CRITICAL'), item('Caio', 'MODERATE'), item('Davi', 'HIGH')]))
      .toEqual(['Bia', 'Davi', 'Caio', 'Ana']);
  });

  it('uses the score to break ties inside the same level', () => {
    expect(order([item('Ana', 'HIGH', 7), item('Bia', 'HIGH', 9)])).toEqual(['Bia', 'Ana']);
  });

  it('puts unclassified triages after classified ones and never-triaged patients last', () => {
    expect(order([item('Sem triagem'), item('Antiga', null), item('Baixo', 'LOW')]))
      .toEqual(['Baixo', 'Antiga', 'Sem triagem']);
  });
});

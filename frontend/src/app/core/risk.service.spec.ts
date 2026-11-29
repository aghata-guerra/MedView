import { TriageData, classifyTriage } from './risk.service';

const normal: TriageData = {
  systolicPressure: 118,
  diastolicPressure: 76,
  glucoseMgDl: 90,
  fasting: true,
  diabetes: false,
  hypertension: false,
  cardiovascularDisease: false,
  kidneyDisease: false,
  obesity: false,
  ageAtTriage: 40,
};

describe('classifyTriage (simulated rules)', () => {
  it('classifies normal values as Low', () => {
    const result = classifyTriage(normal);
    expect(result.level).toBe('Low');
    expect(result.score).toBe(0);
    expect(result.reasons.length).toBe(1);
  });

  it('classifies stage 1 hypertension with diagnosis as Moderate', () => {
    const result = classifyTriage({ ...normal, systolicPressure: 145, hypertension: true });
    expect(result.level).toBe('Moderate');
    expect(result.score).toBe(3);
  });

  it('classifies several risk factors as High', () => {
    const result = classifyTriage({
      ...normal,
      systolicPressure: 165,
      glucoseMgDl: 140,
      diabetes: true,
      hypertension: true,
    });
    expect(result.level).toBe('High');
  });

  it('classifies a hypertensive crisis as Critical even without other factors', () => {
    expect(classifyTriage({ ...normal, systolicPressure: 190 }).level).toBe('Critical');
  });

  it('classifies severe hypoglycemia as Critical', () => {
    expect(classifyTriage({ ...normal, glucoseMgDl: 45 }).level).toBe('Critical');
  });

  it('uses the random-glucose limits when the patient is not fasting', () => {
    expect(classifyTriage({ ...normal, glucoseMgDl: 130, fasting: false }).score).toBe(0);
    expect(classifyTriage({ ...normal, glucoseMgDl: 130, fasting: true }).score).toBe(2);
  });
});

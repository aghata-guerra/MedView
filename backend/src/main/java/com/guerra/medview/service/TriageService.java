package com.guerra.medview.service;

import com.guerra.medview.dto.TriageRequest;
import com.guerra.medview.exception.BusinessRuleException;
import com.guerra.medview.exception.DoctorNotFoundException;
import com.guerra.medview.exception.PatientNotFoundException;
import com.guerra.medview.exception.TriageNotFoundException;
import com.guerra.medview.model.Doctor;
import com.guerra.medview.model.Patient;
import com.guerra.medview.model.Triage;
import com.guerra.medview.repository.DoctorRepository;
import com.guerra.medview.repository.PatientRepository;
import com.guerra.medview.repository.TriageRepository;
import com.guerra.medview.service.risk.RiskAssessment;
import com.guerra.medview.service.risk.RiskClassifier;
import com.guerra.medview.service.risk.RiskInput;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.Period;
import java.util.List;

@Service
public class TriageService {

    private final TriageRepository triageRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final RiskClassifier riskClassifier;
    private final Clock clock;

    public TriageService(TriageRepository triageRepository,
                         PatientRepository patientRepository,
                         DoctorRepository doctorRepository,
                         RiskClassifier riskClassifier,
                         Clock clock) {
        this.triageRepository = triageRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.riskClassifier = riskClassifier;
        this.clock = clock;
    }

    @Transactional
    public Triage register(Long patientId, Long doctorId, TriageRequest request) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new PatientNotFoundException(patientId));
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> new DoctorNotFoundException(doctorId));

        if (patient.getBirthDate() == null) {
            throw new BusinessRuleException("Patient has no birth date; update the patient before the triage");
        }
        if (request.systolicPressure() <= request.diastolicPressure()) {
            throw new BusinessRuleException("Systolic pressure must be greater than diastolic pressure");
        }

        LocalDateTime now = LocalDateTime.now(clock);

        Triage triage = new Triage();
        triage.setPatient(patient);
        triage.setDoctor(doctor);
        triage.setTriagedAt(now);
        triage.setAgeAtTriage(Period.between(patient.getBirthDate(), now.toLocalDate()).getYears());
        triage.setSystolicPressure(request.systolicPressure());
        triage.setDiastolicPressure(request.diastolicPressure());
        triage.setGlucoseMgDl(request.glucoseMgDl());
        triage.setFasting(request.fasting());
        triage.setDiabetes(request.diabetes());
        triage.setHypertension(request.hypertension());
        triage.setCardiovascularDisease(request.cardiovascularDisease());
        triage.setKidneyDisease(request.kidneyDisease());
        triage.setObesity(request.obesity());
        triage.setNotes(request.notes());

        RiskAssessment risk = riskClassifier.classify(new RiskInput(
                triage.getAgeAtTriage(),
                triage.getSystolicPressure(),
                triage.getDiastolicPressure(),
                triage.getGlucoseMgDl(),
                triage.isFasting(),
                triage.isDiabetes(),
                triage.isHypertension(),
                triage.isCardiovascularDisease(),
                triage.isKidneyDisease(),
                triage.isObesity()));
        triage.setRiskLevel(risk.level());
        triage.setRiskScore(risk.score());
        triage.setRiskReasons(new java.util.ArrayList<>(risk.reasons()));
        triage.setReferral(risk.referral());
        return triageRepository.save(triage);
    }

    @Transactional(readOnly = true)
    public Triage findById(Long id) {
        return triageRepository.findById(id).orElseThrow(() -> new TriageNotFoundException(id));
    }

    /** History of a patient, most recent first. */
    @Transactional(readOnly = true)
    public List<Triage> findByPatient(Long patientId) {
        if (!patientRepository.existsById(patientId)) {
            throw new PatientNotFoundException(patientId);
        }
        return triageRepository.findByPatientIdOrderByTriagedAtDesc(patientId);
    }
}

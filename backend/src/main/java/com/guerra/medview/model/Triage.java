package com.guerra.medview.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * One triage (screening) of a patient, performed by a doctor.
 * The patient and the doctor are foreign keys (patient_id, doctor_id).
 * The risk classification will be computed from these data in the next step.
 */
@Entity
@Table(name = "triages")
public class Triage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "doctor_id", nullable = false)
    private Doctor doctor;

    @Column(name = "triaged_at", nullable = false)
    private LocalDateTime triagedAt;

    /** Age on the day of the triage (snapshot, so the history does not change as the patient ages). */
    @Column(name = "age_at_triage", nullable = false)
    private int ageAtTriage;

    @Column(name = "systolic_pressure", nullable = false)
    private int systolicPressure;

    @Column(name = "diastolic_pressure", nullable = false)
    private int diastolicPressure;

    @Column(name = "glucose_mg_dl", nullable = false)
    private int glucoseMgDl;

    @Column(nullable = false)
    private boolean fasting;

    @Column(nullable = false)
    private boolean diabetes;

    @Column(nullable = false)
    private boolean hypertension;

    @Column(name = "cardiovascular_disease", nullable = false)
    private boolean cardiovascularDisease;

    @Column(name = "kidney_disease", nullable = false)
    private boolean kidneyDisease;

    @Column(nullable = false)
    private boolean obesity;

    @Column(length = 500)
    private String notes;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Patient getPatient() { return patient; }
    public void setPatient(Patient patient) { this.patient = patient; }

    public Doctor getDoctor() { return doctor; }
    public void setDoctor(Doctor doctor) { this.doctor = doctor; }

    public LocalDateTime getTriagedAt() { return triagedAt; }
    public void setTriagedAt(LocalDateTime triagedAt) { this.triagedAt = triagedAt; }

    public int getAgeAtTriage() { return ageAtTriage; }
    public void setAgeAtTriage(int ageAtTriage) { this.ageAtTriage = ageAtTriage; }

    public int getSystolicPressure() { return systolicPressure; }
    public void setSystolicPressure(int systolicPressure) { this.systolicPressure = systolicPressure; }

    public int getDiastolicPressure() { return diastolicPressure; }
    public void setDiastolicPressure(int diastolicPressure) { this.diastolicPressure = diastolicPressure; }

    public int getGlucoseMgDl() { return glucoseMgDl; }
    public void setGlucoseMgDl(int glucoseMgDl) { this.glucoseMgDl = glucoseMgDl; }

    public boolean isFasting() { return fasting; }
    public void setFasting(boolean fasting) { this.fasting = fasting; }

    public boolean isDiabetes() { return diabetes; }
    public void setDiabetes(boolean diabetes) { this.diabetes = diabetes; }

    public boolean isHypertension() { return hypertension; }
    public void setHypertension(boolean hypertension) { this.hypertension = hypertension; }

    public boolean isCardiovascularDisease() { return cardiovascularDisease; }
    public void setCardiovascularDisease(boolean cardiovascularDisease) { this.cardiovascularDisease = cardiovascularDisease; }

    public boolean isKidneyDisease() { return kidneyDisease; }
    public void setKidneyDisease(boolean kidneyDisease) { this.kidneyDisease = kidneyDisease; }

    public boolean isObesity() { return obesity; }
    public void setObesity(boolean obesity) { this.obesity = obesity; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}

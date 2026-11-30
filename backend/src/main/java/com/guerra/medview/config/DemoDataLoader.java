package com.guerra.medview.config;

import com.guerra.medview.dto.AddressRequest;
import com.guerra.medview.dto.PatientRequest;
import com.guerra.medview.dto.RegisterDoctorRequest;
import com.guerra.medview.dto.TriageRequest;
import com.guerra.medview.model.Doctor;
import com.guerra.medview.model.Patient;
import com.guerra.medview.repository.DoctorRepository;
import com.guerra.medview.service.AuthService;
import com.guerra.medview.service.PatientService;
import com.guerra.medview.service.TriageService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

/**
 * Creates a demo doctor, patients and triages (one of each risk level) for presentations.
 * Only runs with the "demo" profile and only when the demo doctor does not exist yet.
 * Login: demo@medview.com / demo12345
 */
@Component
@Profile("demo")
public class DemoDataLoader implements CommandLineRunner {

    public static final String DEMO_EMAIL = "demo@medview.com";
    public static final String DEMO_PASSWORD = "demo12345";

    private final DoctorRepository doctorRepository;
    private final AuthService authService;
    private final PatientService patientService;
    private final TriageService triageService;

    public DemoDataLoader(DoctorRepository doctorRepository, AuthService authService,
                          PatientService patientService, TriageService triageService) {
        this.doctorRepository = doctorRepository;
        this.authService = authService;
        this.patientService = patientService;
        this.triageService = triageService;
    }

    @Override
    public void run(String... args) {
        if (doctorRepository.existsByEmail(DEMO_EMAIL)) {
            return;
        }
        Doctor doctor = authService.register(
                new RegisterDoctorRequest("Dr. Severino", DEMO_EMAIL, "529.982.247-25", DEMO_PASSWORD));

        // name, birth date, systolic, diastolic, glucose, fasting, diabetes, hypertension, cardiovascular, kidney, obesity
        // Expected level in the comment (see RiskClassifier).
        triage(doctor, "Theo Colombiano De Brito", LocalDate.of(1950, 2, 16), 170, 105, 230, true, true, true, true, false, false);   // CRITICAL
        triage(doctor, "Jamilly Lirou Guel", LocalDate.of(1962, 7, 1), 190, 125, 110, true, false, true, false, false, false);      // CRITICAL
        triage(doctor, "Aniele Rodrigues da Silva", LocalDate.of(1971, 9, 15), 152, 96, 140, true, false, true, false, false, true);     // HIGH
        triage(doctor, "Aghata Junia Guerra", LocalDate.of(1980, 12, 24), 150, 95, 180, true, true, false, false, false, false); // HIGH
        triage(doctor, "Chrystian Gray", LocalDate.of(1958, 4, 4), 145, 92, 150, false, false, true, false, false, false);   // HIGH
        triage(doctor, "Clau Claudia Claudiane Claudete", LocalDate.of(1985, 2, 10), 135, 85, 108, true, false, false, false, false, true);   // MODERATE
        triage(doctor, "Raul Doismil e Um", LocalDate.of(1978, 11, 30), 128, 82, 118, true, false, false, false, false, false);  // MODERATE
        triage(doctor, "Eli Kazer", LocalDate.of(1995, 8, 8), 118, 76, 90, true, false, false, false, false, false);     // LOW
        triage(doctor, "Jhorsh Junior", LocalDate.of(2000, 2, 20), 112, 72, 85, true, false, false, false, false, false);      // LOW
        triage(doctor, "João das Neves", LocalDate.of(1990, 10, 10), 124, 79, 95, false, false, false, false, false, false);     // LOW
    }

    private void triage(Doctor doctor, String name, LocalDate birthDate, int systolic, int diastolic, int glucose,
                        boolean fasting, boolean diabetes, boolean hypertension, boolean cardiovascular,
                        boolean kidney, boolean obesity) {
        Patient patient = patientService.register(new PatientRequest(name, birthDate,
                new AddressRequest("Rua Exemplo, 100", "Gravatá", "PE"), false));
        triageService.register(patient.getId(), doctor.getId(), new TriageRequest(
                systolic, diastolic, glucose, fasting, diabetes, hypertension, cardiovascular, kidney, obesity,
                "Demo data"));
    }
}

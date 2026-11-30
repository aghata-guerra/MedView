package com.guerra.medview.service;

import com.guerra.medview.dto.PatientRequest;
import com.guerra.medview.exception.PatientHasTriagesException;
import com.guerra.medview.exception.PatientNotFoundException;
import com.guerra.medview.model.Address;
import com.guerra.medview.model.Patient;
import com.guerra.medview.repository.PatientRepository;
import com.guerra.medview.repository.TriageRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class PatientService {

    private final PatientRepository patientRepository;
    private final TriageRepository triageRepository;

    public PatientService(PatientRepository patientRepository, TriageRepository triageRepository) {
        this.patientRepository = patientRepository;
        this.triageRepository = triageRepository;
    }

    @Transactional
    public Patient register(PatientRequest request) {
        Patient patient = new Patient();
        copyFields(patient, request);
        return patientRepository.save(patient);
    }

    @Transactional(readOnly = true)
    public Patient findById(Long id) {
        return getOrThrow(id);
    }

    /** Lists patients ordered by name; when {@code name} is given, filters by a case-insensitive partial match. */
    @Transactional(readOnly = true)
    public List<Patient> search(String name) {
        if (name == null || name.isBlank()) {
            return patientRepository.findAll(Sort.by("name").ascending());
        }
        return patientRepository.findByNameContainingIgnoreCaseOrderByNameAsc(name.trim());
    }

    @Transactional
    public void update(Long id, PatientRequest request) {
        Patient patient = getOrThrow(id);
        copyFields(patient, request);
        patientRepository.save(patient);
    }

    @Transactional
    public void delete(Long id) {
        Patient patient = getOrThrow(id);
        // The clinical history must not be lost: a patient with triages cannot be deleted.
        if (triageRepository.existsByPatientId(id)) {
            throw new PatientHasTriagesException(id);
        }
        patientRepository.delete(patient);
    }

    private Patient getOrThrow(Long id) {
        return patientRepository.findById(id).orElseThrow(() -> new PatientNotFoundException(id));
    }

    /**
     * Copies the request into the entity. An existing address row is reused, so an
     * update does not leave orphan rows in the addresses table.
     */
    private void copyFields(Patient patient, PatientRequest request) {
        patient.setName(request.name());
        patient.setBirthDate(request.birthDate());

        Address address = patient.getAddress() != null ? patient.getAddress() : new Address();
        address.setStreet(request.address().street());
        address.setCity(request.address().city());
        address.setState(request.address().state());
        patient.setAddress(address);
        patient.setTransferredFromAnotherHospital(request.transferredFromAnotherHospital());
    }
}

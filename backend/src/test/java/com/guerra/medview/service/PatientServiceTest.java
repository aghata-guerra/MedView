package com.guerra.medview.service;

import com.guerra.medview.dto.AddressRequest;
import com.guerra.medview.dto.PatientRequest;
import com.guerra.medview.exception.PatientHasTriagesException;
import com.guerra.medview.exception.PatientNotFoundException;
import com.guerra.medview.model.Address;
import com.guerra.medview.model.Patient;
import com.guerra.medview.repository.PatientRepository;
import com.guerra.medview.repository.TriageRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PatientServiceTest {

    @Mock
    private PatientRepository patientRepository;

    @Mock
    private TriageRepository triageRepository;

    @InjectMocks
    private PatientService patientService;

    private static PatientRequest request(String name, String city) {
        return new PatientRequest(name, LocalDate.of(1980, 5, 20), new AddressRequest("Rua A", city, "PE"), false);
    }

    @Test
    void registerSavesPatientWithAddress() {
        when(patientRepository.save(any(Patient.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Patient saved = patientService.register(request("Maria", "Recife"));

        assertEquals("Maria", saved.getName());
        assertEquals("Recife", saved.getAddress().getCity());
        assertEquals(LocalDate.of(1980, 5, 20), saved.getBirthDate());
        verify(patientRepository).save(saved);
    }

    @Test
    void findByIdReturnsPatient() {
        Patient patient = new Patient();
        patient.setId(1L);
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));

        assertSame(patient, patientService.findById(1L));
    }

    @Test
    void findByIdThrowsWhenMissing() {
        when(patientRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(PatientNotFoundException.class, () -> patientService.findById(99L));
    }

    @Test
    void updateChangesFieldsAndKeepsTheSameAddressRow() {
        Address address = new Address();
        address.setCity("Recife");
        Patient existing = new Patient();
        existing.setName("Maria");
        existing.setAddress(address);
        when(patientRepository.findById(1L)).thenReturn(Optional.of(existing));

        patientService.update(1L, request("Maria Souza", "Olinda"));

        assertEquals("Maria Souza", existing.getName());
        assertSame(address, existing.getAddress());
        assertEquals("Olinda", address.getCity());
        verify(patientRepository).save(existing);
    }

    @Test
    void updateThrowsWhenMissing() {
        when(patientRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(PatientNotFoundException.class, () -> patientService.update(99L, request("Maria", "Recife")));
        verify(patientRepository, never()).save(any(Patient.class));
    }

    @Test
    void deleteRemovesPatient() {
        Patient patient = new Patient();
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));

        patientService.delete(1L);

        verify(patientRepository).delete(patient);
    }

    @Test
    void deleteThrowsWhenMissing() {
        when(patientRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(PatientNotFoundException.class, () -> patientService.delete(99L));
        verify(patientRepository, never()).delete(any(Patient.class));
    }

    @Test
    void deleteIsRefusedWhenPatientHasTriages() {
        Patient patient = new Patient();
        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(triageRepository.existsByPatientId(1L)).thenReturn(true);

        assertThrows(PatientHasTriagesException.class, () -> patientService.delete(1L));
        verify(patientRepository, never()).delete(any(Patient.class));
    }

    @Test
    void searchWithoutNameListsAll() {
        Patient patient = new Patient();
        when(patientRepository.findAll(any(org.springframework.data.domain.Sort.class))).thenReturn(List.of(patient));

        assertEquals(1, patientService.search("  ").size());
    }

    @Test
    void searchWithNameFiltersByName() {
        Patient patient = new Patient();
        when(patientRepository.findByNameContainingIgnoreCaseOrderByNameAsc("mar")).thenReturn(List.of(patient));

        assertEquals(1, patientService.search(" mar ").size());
    }
}

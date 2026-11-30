package com.guerra.medview.model;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.ColumnDefault;

import java.time.LocalDate;

@Entity
@Table(name = "patients")
public class Patient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    /** Age is an aggravating risk factor, so the birth date is stored (age is computed from it). */
    @Column(name = "birth_date")
    private LocalDate birthDate;

    /** Whether the patient arrived transferred from another hospital (helps avoid improper transfers). */
    @Column(name = "transferred_from_another_hospital", nullable = false)
    @ColumnDefault("false") // lets H2 add the column to a database that already has patients
    private boolean transferredFromAnotherHospital;

    @OneToOne(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "address_id")
    private Address address;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public LocalDate getBirthDate() {
        return birthDate;
    }

    public void setBirthDate(LocalDate birthDate) {
        this.birthDate = birthDate;
    }

    public boolean isTransferredFromAnotherHospital() {
        return transferredFromAnotherHospital;
    }

    public void setTransferredFromAnotherHospital(boolean transferredFromAnotherHospital) {
        this.transferredFromAnotherHospital = transferredFromAnotherHospital;
    }

    public Address getAddress() {
        return address;
    }

    public void setAddress(Address address) {
        this.address = address;
    }
}

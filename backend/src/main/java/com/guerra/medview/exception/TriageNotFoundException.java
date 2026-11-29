package com.guerra.medview.exception;

public class TriageNotFoundException extends RuntimeException {

    public TriageNotFoundException(Long id) {
        super("Triage not found: " + id);
    }
}

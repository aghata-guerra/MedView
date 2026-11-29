package com.guerra.medview.exception;

/** A well-formed request that breaks a business rule (answered with HTTP 422). */
public class BusinessRuleException extends RuntimeException {

    public BusinessRuleException(String message) {
        super(message);
    }
}

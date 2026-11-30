package com.guerra.medview.exception;

public class InvalidCepException extends RuntimeException {

    public InvalidCepException() {
        super("CEP must have 8 digits");
    }
}

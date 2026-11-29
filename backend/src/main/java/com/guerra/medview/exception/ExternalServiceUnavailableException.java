package com.guerra.medview.exception;

/** The external API failed or timed out (answered with HTTP 502). */
public class ExternalServiceUnavailableException extends RuntimeException {

    public ExternalServiceUnavailableException(String service, Throwable cause) {
        super("External service unavailable: " + service, cause);
    }
}

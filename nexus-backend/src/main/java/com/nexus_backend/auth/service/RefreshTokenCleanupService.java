
package com.nexus_backend.auth.service;

import com.nexus_backend.auth.repository.RefreshTokenRepository;

import org.springframework.scheduling.annotation.Scheduled;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class RefreshTokenCleanupService {

    private static final Logger LOGGER = LoggerFactory.getLogger(RefreshTokenCleanupService.class);

    private final RefreshTokenRepository refreshTokenRepository;

    public RefreshTokenCleanupService(
            RefreshTokenRepository refreshTokenRepository
    ) {
        this.refreshTokenRepository = refreshTokenRepository;
    }

    @Scheduled(cron = "0 0 3 * * *")
    @Transactional
    public void limparTokensExpirados() {

        int removidos = refreshTokenRepository.removerExpirados(
                LocalDateTime.now()
        );

        LOGGER.info("Limpeza de refresh tokens concluída; registros removidos={}", removidos);
    }
}

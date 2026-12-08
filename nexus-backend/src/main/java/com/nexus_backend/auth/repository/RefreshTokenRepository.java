
package com.nexus_backend.auth.repository;

import com.nexus_backend.auth.model.RefreshToken;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    Optional<RefreshToken> findByToken(String token);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM RefreshToken r WHERE r.token = :token")
    Optional<RefreshToken> findByTokenComBloqueio(@Param("token") String token);

    void deleteAllByUsuarioId(UUID usuarioId);

    @Modifying
    @Query("DELETE FROM RefreshToken r WHERE r.expiraEm < :agora")
    int removerExpirados(@Param("agora") LocalDateTime agora);
}

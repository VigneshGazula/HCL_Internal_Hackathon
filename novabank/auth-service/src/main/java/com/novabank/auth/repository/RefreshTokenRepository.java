package com.novabank.auth.repository;

import com.novabank.auth.domain.RefreshTokenEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository extends JpaRepository<RefreshTokenEntity, UUID> {
    Optional<RefreshTokenEntity> findByTokenHash(String tokenHash);
    List<RefreshTokenEntity> findByFamilyIdAndRevokedAtIsNull(UUID familyId);
    List<RefreshTokenEntity> findByUserIdAndRevokedAtIsNullOrderByCreatedAtDesc(UUID userId);
    List<RefreshTokenEntity> findByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByCreatedAtDesc(UUID userId, Instant now);
}

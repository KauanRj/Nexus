package com.nexus_backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.nexus_backend.integration.PostgresIntegrationTest;

@PostgresIntegrationTest
class NexusBackendApplicationTests {

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Test
	void contextoCompletoIniciaEAsMigrationsFlywayEstaoAplicadas() {
		assertTrue(jdbcTemplate.queryForObject(
				"SELECT to_regclass('public.usuarios') IS NOT NULL", Boolean.class));
		assertTrue(jdbcTemplate.queryForObject(
				"SELECT to_regclass('public.refresh_tokens') IS NOT NULL", Boolean.class));
		assertEquals(3, jdbcTemplate.queryForObject(
				"SELECT count(*) FROM flyway_schema_history WHERE success = TRUE", Integer.class));
	}
}

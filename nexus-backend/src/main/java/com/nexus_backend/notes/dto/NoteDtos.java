package com.nexus_backend.notes.dto;

import tools.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class NoteDtos {
    private NoteDtos() {}

    public record CreateNoteRequest(@Size(max = 200) String title, Integer formatVersion,
                                    Map<String, Object> document, UUID folderId,
                                    List<UUID> tagIds) {}
    public record UpdateNoteRequest(@Size(max = 200) String title, Boolean favorite,
                                    Boolean pinned, JsonNode folderId) {}
    public record UpdateContentRequest(Integer formatVersion, Map<String, Object> document) {}
    public record UpdateTagsRequest(List<UUID> tagIds) {}
    public record CreateNamedRequest(@NotBlank @Size(max = 100) String name) {}
    public record UpdateNamedRequest(@NotBlank @Size(max = 100) String name) {}
    public record NoteResponse(UUID id, String title, UUID folderId, List<UUID> tagIds,
                               boolean favorite, boolean pinned, LocalDateTime archivedAt,
                               LocalDateTime deletedAt, int formatVersion,
                               Map<String,Object> document, LocalDateTime createdAt,
                               LocalDateTime updatedAt, long version) {}
    public record NoteSummaryResponse(UUID id, String title, String preview, UUID folderId,
                                      List<UUID> tagIds, boolean favorite, boolean pinned,
                                      LocalDateTime archivedAt, LocalDateTime deletedAt,
                                      LocalDateTime createdAt, LocalDateTime updatedAt,
                                      long version) {}
    public record NamedResponse(UUID id, String name, LocalDateTime createdAt,
                                LocalDateTime updatedAt) {}
    public record PageResponse<T>(List<T> items, int page, int size, long totalItems,
                                  int totalPages) {}
}

package com.nexus_backend.notes.service;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import com.nexus_backend.notes.exception.InvalidNoteContentException;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Validates the versioned, editor-independent notes document contract. */
@Component
public class NoteDocumentValidator {
    public static final int MAX_BLOCKS = 1_000;
    public static final int MAX_DEPTH = 8;
    public static final int MAX_DOCUMENT_BYTES = 1_048_576;
    public static final int MAX_TEXT_CHARS = 500_000;
    private static final Set<String> BLOCK_TYPES = Set.of("paragraph", "heading", "bulletList",
            "numberedList", "checklist", "code", "quote", "divider", "callout");
    private static final Set<String> BLOCK_KEYS = Set.of("id", "type", "content", "properties", "children");
    private static final Set<String> MARKS = Set.of("bold", "italic", "underline", "strike", "code", "link");
    private final ObjectMapper mapper;

    public NoteDocumentValidator(ObjectMapper mapper) { this.mapper = mapper; }

    public ValidatedDocument validate(int formatVersion, Map<String,Object> document) {
        if (formatVersion != 1) throw new InvalidNoteContentException("A versão do documento não é compatível.");
        if (document == null || !document.keySet().equals(Set.of("blocks")) || !(document.get("blocks") instanceof List<?> blocks))
            throw invalid("O documento deve conter somente uma lista 'blocks'.");
        try {
            if (mapper.writeValueAsBytes(document).length > MAX_DOCUMENT_BYTES) throw invalid("O documento excede o limite de 1 MiB.");
        } catch (JacksonException e) { throw invalid("O documento não pode ser serializado."); }
        if (blocks.size() > MAX_BLOCKS) throw invalid("O documento excede o limite de blocos.");
        State state = new State();
        validateBlocks(blocks, 1, state);
        return new ValidatedDocument(document, String.join(" ", state.text).strip());
    }

    private void validateBlocks(List<?> blocks, int depth, State state) {
        if (depth > MAX_DEPTH) throw invalid("O documento excede a profundidade permitida.");
        for (Object raw : blocks) {
            if (++state.count > MAX_BLOCKS || !(raw instanceof Map<?,?> block)) throw invalid("Bloco inválido.");
            if (!BLOCK_KEYS.containsAll(block.keySet()) || !(block.get("id") instanceof String id) || id.isBlank() || id.length() > 128
                    || !state.ids.add(id) || !(block.get("type") instanceof String type) || !BLOCK_TYPES.contains(type))
                throw invalid("Identificador, propriedades ou tipo de bloco inválido.");
            validateProperties(type, block.get("properties"));
            collectContent(block.get("content"), state);
            Object childrenValue = block.get("children");
            if (childrenValue != null) {
                if (!Set.of("bulletList", "numberedList", "checklist").contains(type) || !(childrenValue instanceof List<?> children))
                    throw invalid("Este tipo de bloco não permite blocos aninhados.");
                validateBlocks(children, depth + 1, state);
            }
        }
    }

    private void validateProperties(String type, Object value) {
        if (value == null) return;
        if (!(value instanceof Map<?,?> props)) throw invalid("As propriedades do bloco devem ser um objeto.");
        Set<String> allowed = switch (type) {
            case "heading" -> Set.of("level");
            case "checklist" -> Set.of("checked");
            case "code" -> Set.of("language");
            case "callout" -> Set.of("tone");
            default -> Set.of();
        };
        if (!allowed.containsAll(props.keySet())) throw invalid("Propriedade de bloco não permitida.");
        if (type.equals("heading") && (!(props.get("level") instanceof Number n) || n.intValue() < 1 || n.intValue() > 3))
            throw invalid("O nível do título deve ser de 1 a 3.");
        if (type.equals("checklist") && props.containsKey("checked") && !(props.get("checked") instanceof Boolean))
            throw invalid("O estado do checklist deve ser booleano.");
        if (type.equals("code") && props.get("language") != null && (!(props.get("language") instanceof String s) || s.length() > 40))
            throw invalid("A linguagem do bloco de código é inválida.");
        if (type.equals("callout") && props.get("tone") != null && !Set.of("info", "success", "warning", "danger").contains(props.get("tone")))
            throw invalid("O estilo do callout é inválido.");
    }

    private void collectContent(Object value, State state) {
        if (value == null) return;
        if (value instanceof String s) { addText(s, state); return; }
        if (!(value instanceof List<?> runs)) throw invalid("O conteúdo deve ser texto ou uma lista de trechos.");
        for (Object raw : runs) {
            if (!(raw instanceof Map<?,?> run) || !Set.of("text", "marks").containsAll(run.keySet()) || !(run.get("text") instanceof String text))
                throw invalid("Trecho de texto inválido.");
            Object marksRaw = run.get("marks");
            if (marksRaw != null) {
                if (!(marksRaw instanceof List<?> marks)) throw invalid("A formatação inline é inválida.");
                for (Object markRaw : marks) {
                    if (!(markRaw instanceof Map<?,?> mark) || mark.size() != 1) throw invalid("Marca de formatação inválida.");
                    Object key = mark.keySet().iterator().next();
                    if (!(key instanceof String name) || !MARKS.contains(name)) throw invalid("Formatação não permitida.");
                    if (name.equals("link")) validateLink(mark.get(name));
                    else if (mark.get(name) != null && !(mark.get(name) instanceof Boolean) && !(mark.get(name) instanceof Map<?,?>)) throw invalid("Formato de marca inválido.");
                }
            }
            addText(text, state);
        }
    }

    private void validateLink(Object value) {
        if (!(value instanceof String href) || href.length() > 2_048 || href.startsWith("//")) throw invalid("O link é inválido.");
        try {
            URI uri = URI.create(href);
            String scheme = uri.getScheme();
            if (scheme != null && !Set.of("http", "https", "mailto").contains(scheme.toLowerCase())) throw invalid("O protocolo do link não é permitido.");
        } catch (IllegalArgumentException e) { throw invalid("O link é inválido."); }
    }

    private void addText(String text, State state) {
        state.textChars += text.length();
        if (state.textChars > MAX_TEXT_CHARS) throw invalid("O texto do documento excede o limite permitido.");
        state.text.add(text);
    }
    private InvalidNoteContentException invalid(String message) { return new InvalidNoteContentException(message); }
    private static final class State { int count, textChars; Set<String> ids = new HashSet<>(); List<String> text = new ArrayList<>(); }
    public record ValidatedDocument(Map<String,Object> document, String searchableText) {}
}

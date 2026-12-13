package com.nexus_backend.notes.service;

import com.nexus_backend.notes.exception.InvalidNoteContentException;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class NoteDocumentValidatorTest {
    private final NoteDocumentValidator validator = new NoteDocumentValidator(JsonMapper.builder().build());

    @Test void acceptsEmptyDocumentAndExtractsNothing() {
        var result=validator.validate(1,Map.of("blocks",List.of()));
        assertTrue(result.searchableText().isEmpty());
    }
    @Test void extractsTextFromRichTextAndCodeWithoutTreatingHtmlAsExecutable() {
        Map<String,Object> doc=Map.of("blocks",List.of(
                Map.of("id","a","type","paragraph","content",List.of(Map.of("text","<script>alert(1)</script>"))),
                Map.of("id","b","type","code","content","const x = 1")));
        assertTrue(validator.validate(1,doc).searchableText().contains("<script>alert(1)</script>"));
        assertTrue(validator.validate(1,doc).searchableText().contains("const x = 1"));
    }
    @Test void rejectsUnknownFormatAndMalformedRoot() {
        assertThrows(InvalidNoteContentException.class,()->validator.validate(2,Map.of("blocks",List.of())));
        assertThrows(InvalidNoteContentException.class,()->validator.validate(1,Map.of("html","<b>x</b>")));
    }
    @Test void rejectsDuplicateBlockIdsAndUnsupportedTypes() {
        assertThrows(InvalidNoteContentException.class,()->validator.validate(1,Map.of("blocks",List.of(
                Map.of("id","same","type","paragraph","content","a"),Map.of("id","same","type","paragraph","content","b")))));
        assertThrows(InvalidNoteContentException.class,()->validator.validate(1,Map.of("blocks",List.of(Map.of("id","x","type","html","content","<b>x</b>")))));
    }
    @Test void rejectsUnsafeLinkProtocolsButAcceptsHttps() {
        Map<String,Object> unsafe=Map.of("blocks",List.of(Map.of("id","a","type","paragraph","content",List.of(Map.of("text","x","marks",List.of(Map.of("link","javascript:alert(1)")))))));
        assertThrows(InvalidNoteContentException.class,()->validator.validate(1,unsafe));
        Map<String,Object> safe=Map.of("blocks",List.of(Map.of("id","a","type","paragraph","content",List.of(Map.of("text","x","marks",List.of(Map.of("link","https://example.test")))))));
        assertDoesNotThrow(()->validator.validate(1,safe));
    }
    @Test void rejectsInvalidHeadingAndDeepNesting() {
        assertThrows(InvalidNoteContentException.class,()->validator.validate(1,Map.of("blocks",List.of(Map.of("id","a","type","heading","properties",Map.of("level",4))))));
        Map<String,Object> block=Map.of("id","z","type","bulletList","children",List.of());
        for(int i=0;i<9;i++) block=Map.of("id","n"+i,"type","bulletList","children",List.of(block));
        Map<String,Object> root=block;
        assertThrows(InvalidNoteContentException.class,()->validator.validate(1,Map.of("blocks",List.of(root))));
    }
}

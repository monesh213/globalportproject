package com.globalport.service;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;

/** Reads offer letters on the server, so the text cannot be faked by the browser. */
public final class TextExtractor {
    private static final int LIMIT = 5000;

    public static String extract(String contentType, byte[] data) {
        try {
            String text = "";
            if ("application/pdf".equals(contentType)) {
                try (PDDocument doc = Loader.loadPDF(data)) {
                    PDFTextStripper stripper = new PDFTextStripper();
                    stripper.setEndPage(5);
                    text = stripper.getText(doc);
                }
            } else if (contentType.endsWith("wordprocessingml.document")) {
                text = docx(data);
            } else if ("text/plain".equals(contentType)) {
                text = new String(data, StandardCharsets.UTF_8);
            }
            return text.length() > LIMIT ? text.substring(0, LIMIT) : text;
        } catch (IOException | RuntimeException unreadable) {
            return "";
        }
    }

    private static String docx(byte[] data) throws IOException {
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(data))) {
            for (ZipEntry entry = zip.getNextEntry(); entry != null; entry = zip.getNextEntry()) {
                if (!entry.getName().equals("word/document.xml")) continue;
                // Capped read protects against zip bombs.
                String xml = new String(zip.readNBytes(2_000_000), StandardCharsets.UTF_8);
                return xml.replace("</w:p>", " ").replaceAll("<[^>]+>", "");
            }
        }
        return "";
    }

    private TextExtractor() {}
}

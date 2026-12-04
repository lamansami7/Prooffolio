import "server-only";

import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ResumeDocument, ResumeEntry } from "@/lib/resume/types";

/**
 * PDF rendering for Prooffolio resumes.
 *
 * Design rules:
 *  - single column, real selectable text, no images or icon fonts (ATS friendly);
 *  - no content is invented: empty sections are omitted entirely;
 *  - long documents flow onto additional A4 pages automatically.
 *
 * All text was cleaned in `buildResumeDocument`, which strips control
 * characters that would otherwise destabilise the renderer.
 */

const INK = "#111827";
const MUTED = "#4b5563";
const RULE = "#d1d5db";

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#ffffff",
    color: INK,
    fontFamily: "Helvetica",
    fontSize: 10,
    lineHeight: 1.42,
  },
  header: { marginBottom: 12 },
  name: { fontSize: 21, fontFamily: "Helvetica-Bold", letterSpacing: 0.4 },
  contact: { marginTop: 5, fontSize: 9, color: MUTED },
  section: { marginTop: 13 },
  sectionHeading: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    paddingBottom: 3,
    borderBottomWidth: 0.7,
    borderBottomColor: RULE,
    marginBottom: 6,
  },
  paragraph: { fontSize: 10, color: INK },
  entry: { marginBottom: 8 },
  entryHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  entryTitle: { fontFamily: "Helvetica-Bold", fontSize: 10, flexShrink: 1, paddingRight: 8 },
  entryMeta: { fontSize: 8.5, color: MUTED, flexShrink: 0 },
  entrySubtitle: { fontSize: 9.5, color: MUTED, marginTop: 1 },
  bulletRow: { flexDirection: "row", marginTop: 2, paddingLeft: 2 },
  bulletGlyph: { width: 9, fontSize: 10, color: MUTED },
  bulletText: { flex: 1, fontSize: 9.5, color: INK },
  skillRow: { flexDirection: "row", marginBottom: 3 },
  skillCategory: { width: 96, fontFamily: "Helvetica-Bold", fontSize: 9, color: INK },
  skillItems: { flex: 1, fontSize: 9, color: INK },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 48,
    right: 48,
    fontSize: 7.5,
    color: MUTED,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.5,
    borderTopColor: RULE,
    paddingTop: 4,
  },
  emptyNotice: { marginTop: 18, fontSize: 9.5, color: MUTED, fontStyle: "italic" },
});

const templateStyles = {
  classic: {
    page: { paddingVertical: 46, paddingHorizontal: 52 },
    header: { alignItems: "center" as const, textAlign: "center" as const },
    contact: { textAlign: "center" as const },
    sectionHeading: { textAlign: "center" as const },
  },
  modern: {
    page: { paddingVertical: 44, paddingHorizontal: 48 },
    header: {
      alignItems: "flex-start" as const,
      borderLeftWidth: 3,
      borderLeftColor: "#1d4ed8",
      paddingLeft: 10,
    },
    contact: { textAlign: "left" as const },
    sectionHeading: { color: "#1d4ed8", borderBottomColor: "#bfdbfe" },
  },
  compact: {
    page: { paddingVertical: 32, paddingHorizontal: 36, fontSize: 9.4, lineHeight: 1.3 },
    header: { alignItems: "flex-start" as const, marginBottom: 8 },
    contact: { textAlign: "left" as const },
    sectionHeading: { fontSize: 8.8, marginBottom: 4 },
  },
} as const;

function EntryBlock({ entry }: { entry: ResumeEntry }) {
  return (
    <View style={styles.entry} wrap>
      <View style={styles.entryHead}>
        <Text style={styles.entryTitle}>{entry.title}</Text>
        {entry.meta ? <Text style={styles.entryMeta}>{entry.meta}</Text> : null}
      </View>
      {entry.subtitle ? <Text style={styles.entrySubtitle}>{entry.subtitle}</Text> : null}
      {entry.description ? <Text style={styles.paragraph}>{entry.description}</Text> : null}
      {entry.bullets.map((bullet, index) => (
        <View key={`${entry.id}-bullet-${index}`} style={styles.bulletRow} wrap>
          <Text style={styles.bulletGlyph}>•</Text>
          <Text style={styles.bulletText}>{bullet}</Text>
        </View>
      ))}
    </View>
  );
}

export function ResumePdfDocument({ document }: { document: ResumeDocument }) {
  const template = templateStyles[document.template] ?? templateStyles.classic;
  const printableSections = document.sections.filter((section) => {
    if (section.kind === "text") return Boolean(section.text?.trim());
    if (section.kind === "skills")
      return (section.skillGroups ?? []).some((group) => group.items.length > 0);
    return (section.entries ?? []).length > 0;
  });

  return (
    <Document
      title={`${document.name} — Resume`}
      author={document.name}
      subject="Resume"
      creator="Prooffolio"
      producer="Prooffolio"
      language="en"
    >
      <Page size="A4" style={[styles.page, template.page]} wrap>
        <View style={[styles.header, template.header]} fixed={false}>
          <Text style={[styles.name, document.template === "compact" ? { fontSize: 17 } : {}]}>
            {document.name}
          </Text>
          {document.contactItems.length > 0 ? (
            <Text style={[styles.contact, template.contact]}>
              {document.contactItems.join("   ·   ")}
            </Text>
          ) : null}
        </View>

        {printableSections.map((section) => (
          <View key={section.key} style={styles.section} wrap>
            <Text style={[styles.sectionHeading, template.sectionHeading]}>{section.heading}</Text>

            {section.kind === "text" && section.text ? (
              <Text style={styles.paragraph}>{section.text}</Text>
            ) : null}

            {section.kind === "skills"
              ? (section.skillGroups ?? [])
                  .filter((group) => group.items.length > 0)
                  .map((group) => (
                    <View key={group.category} style={styles.skillRow} wrap>
                      <Text style={styles.skillCategory}>{group.category}</Text>
                      <Text style={styles.skillItems}>{group.items.join(", ")}</Text>
                    </View>
                  ))
              : null}

            {section.kind === "entries"
              ? (section.entries ?? []).map((entry) => <EntryBlock key={entry.id} entry={entry} />)
              : null}
          </View>
        ))}

        {printableSections.length === 0 ? (
          <Text style={styles.emptyNotice}>
            This resume has no sections yet. Add experience, projects or education in Prooffolio,
            then export again.
          </Text>
        ) : null}

        <View style={styles.footer} fixed>
          <Text>{document.name}</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

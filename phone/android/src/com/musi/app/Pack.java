package com.musi.app;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.zip.GZIPInputStream;

/** Checks and unpacks a .musi update. Files are decoded straight to disk, so big updates don't fill the phone's memory. */
final class Pack {
  private static final long MAX = 300L * 1024 * 1024;
  private final Reader in; private final File dir; private long total = 0; private int back = -2;
  private Pack(Reader in, File dir) { this.in = in; this.dir = dir; }

  static String sha256(File f) throws Exception {
    MessageDigest d = MessageDigest.getInstance("SHA-256"); byte[] b = new byte[65536]; int n;
    InputStream i = new FileInputStream(f); try { while ((n = i.read(b)) > 0) d.update(b, 0, n); } finally { i.close(); }
    StringBuilder s = new StringBuilder(); for (byte x : d.digest()) s.append(String.format("%02x", x & 255)); return s.toString();
  }
  /** Unpacks into dir, which must be new. Throws if it isn't a Musi update for this build. */
  static void unpack(File file, File dir, long build) throws IOException {
    Reader r = new BufferedReader(new InputStreamReader(new GZIPInputStream(new FileInputStream(file), 65536), StandardCharsets.UTF_8), 65536);
    try { new Pack(r, dir).run(build); } finally { r.close(); }
  }
  private void run(long build) throws IOException {
    boolean app = false, right = false, files = false; need('{');
    while (true) {
      String k = text(); need(':');
      if (k.equals("app")) app = text().equals("musi");
      else if (k.equals("version")) text();
      else if (k.equals("build")) right = number() == build;
      else if (k.equals("files")) { if (!app || !right) throw new IOException("Not this update"); files(); files = true; }
      else throw new IOException("Unknown part");
      int c = next(); if (c == '}') break; if (c != ',') throw new IOException("Bad file");
    }
    if (!files || !new File(dir, "home/index.html").isFile()) throw new IOException("Not a Musi update");
  }
  private void files() throws IOException {
    need('{'); String root = dir.getCanonicalPath() + File.separator;
    while (true) {
      File f = new File(dir, text()); if (!f.getCanonicalPath().startsWith(root)) throw new IOException("Unsafe path");
      need(':'); need('"'); f.getParentFile().mkdirs();
      OutputStream o = new BufferedOutputStream(new FileOutputStream(f), 65536); try { decode(o); } finally { o.close(); }
      int c = next(); if (c == '}') return; if (c != ',') throw new IOException("Bad file");
    }
  }
  private void decode(OutputStream o) throws IOException {
    int bits = 0, have = 0, c;
    while ((c = in.read()) != '"') {
      int v = c >= 'A' && c <= 'Z' ? c - 'A' : c >= 'a' && c <= 'z' ? c - 'a' + 26 : c >= '0' && c <= '9' ? c - '0' + 52 : c == '+' ? 62 : c == '/' ? 63 : c == '=' ? -2 : -1;
      if (v == -2) continue; if (v < 0) throw new IOException("Bad file");
      bits = (bits << 6) | v; have += 6;
      if (have >= 8) { have -= 8; o.write((bits >> have) & 255); bits &= (1 << have) - 1; if (++total > MAX) throw new IOException("Too big"); }
    }
  }
  private int next() throws IOException { if (back != -2) { int b = back; back = -2; return b; } int c; do c = in.read(); while (c == ' ' || c == '\n' || c == '\r' || c == '\t'); return c; }
  private void need(char want) throws IOException { if (next() != want) throw new IOException("Bad file"); }
  private long number() throws IOException { long n = 0; int c = next(), many = 0; while (c >= '0' && c <= '9') { n = n * 10 + c - '0'; if (++many > 18) throw new IOException("Bad file"); c = in.read(); } back = c; return n; }
  private String text() throws IOException {
    need('"'); StringBuilder s = new StringBuilder(); int c;
    while ((c = in.read()) != '"') {
      if (c < 0 || s.length() > 1000) throw new IOException("Bad file");
      if (c != '\\') { s.append((char) c); continue; }
      c = in.read(); if (c == 'u') { int v = 0; for (int i = 0; i < 4; i++) v = v * 16 + Character.digit(in.read(), 16); s.append((char) v); } else if (c == '"' || c == '\\' || c == '/') s.append((char) c); else throw new IOException("Bad file");
    }
    return s.toString();
  }
}

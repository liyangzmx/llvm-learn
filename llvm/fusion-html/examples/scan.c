// Chapter 5. ASCII teaching language only. No buffer pointers survive feed().
#include <stdio.h>
#include <string.h>

enum Mode { START, NAME, NUMBER, AFTER_GT, AFTER_EQ };
struct Scanner {
    enum Mode mode;
    size_t b, p;                // absolute offsets, [b,p) is the pending word
    int could_be_if;
};

static int letter(unsigned char c) {
    return ('a' <= c && c <= 'z') || ('A' <= c && c <= 'Z') || c == '_';
}
static int digit(unsigned char c) {
    return '0' <= c && c <= '9';
}

static void emit(struct Scanner *s, const char *kind) {
    printf("%s [%zu,%zu)\n", kind, s->b, s->p);
    s->mode = START;
    s->b = s->p;
}

static void finish_word(struct Scanner *s) {
    switch (s->mode) {
    case NAME: emit(s, s->could_be_if && s->p - s->b == 2 ? "IF" : "ID"); break;
    case NUMBER: emit(s, "INT_LITERAL"); break;
    case AFTER_GT: emit(s, "GT"); break;
    case AFTER_EQ: emit(s, "ASSIGN"); break;
    case START: break;
    }
}

static void feed(struct Scanner *s, const unsigned char *chunk, size_t length) {
    for (size_t j = 0; j < length; ) {
        unsigned char c = chunk[j];
        if (s->mode == NAME && (letter(c) || digit(c))) {
            s->could_be_if = s->could_be_if && s->p - s->b == 1 && c == 'f';
        } else if (s->mode == NUMBER && digit(c)) {
            // One more digit. Extend the span without computing a value.
        } else if ((s->mode == AFTER_GT || s->mode == AFTER_EQ) && c == '=') {
            ++s->p;
            ++j;
            emit(s, s->mode == AFTER_GT ? "GE" : "EQ");
            continue;
        } else if (s->mode != START) {
            finish_word(s);
            continue;           // leave c untouched for the next word
        } else if (letter(c)) {
            s->mode = NAME;
            s->could_be_if = c == 'i';
        } else if (digit(c)) {
            s->mode = NUMBER;
        } else if (c == '>' || c == '=') {
            s->mode = c == '>' ? AFTER_GT : AFTER_EQ;
        } else {
            ++s->p;
            ++j;
            if (c == ' ' || c == '\t' || c == '\n') s->b = s->p;
            else emit(s, c == '(' ? "LPAREN" : c == ')' ? "RPAREN" :
                        c == ';' ? "SEMI" : "BAD");
            continue;
        }
        ++s->p;
        ++j;
    }
}

int main(int argc, char **argv) {
    struct Scanner s = {0};
    for (int k = 1; k < argc; ++k)
        feed(&s, (const unsigned char *)argv[k], strlen(argv[k]));
    finish_word(&s);           // here, and only here, the input has ended
    emit(&s, "END");
    return ferror(stdout) ? 1 : 0;
}

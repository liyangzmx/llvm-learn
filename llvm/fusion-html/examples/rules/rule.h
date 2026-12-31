#ifndef GUIDE_RULE_H
#define GUIDE_RULE_H

typedef struct {
    int threshold;
    unsigned calls;
} Env;

typedef struct {
    int (*test)(Env *, int);
    Env *env;
} Rule;

int above(Env *e, int v);
int at_least(Env *e, int v);
int collect(Rule rule, const int *a, int n);
int positive(const int *a, int n);

#endif

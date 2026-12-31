#include "rule.h"

int above(Env *e, int v) {
    ++e->calls;
    return v > e->threshold;
}

int at_least(Env *e, int v) {
    ++e->calls;
    return v >= e->threshold;
}

/* The caller owns both the input array and the environment.
   The input is readable for n elements. All partial sums must fit in int. */
int collect(Rule rule, const int *a, int n) {
    int s = 0;
    for (int i = 0; i < n; ++i) {
        int v = a[i];
        if (rule.test(rule.env, v)) s += v;
    }
    return s;
}

/* This caller only observes the returned sum. */
int positive(const int *a, int n) {
    Env local = {0, 0};
    Rule gt = {above, &local};
    return collect(gt, a, n);
}

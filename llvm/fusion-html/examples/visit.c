#include "visit.h"

int deposit(struct Counter *c, int delta) {
    c->calls += 1;
    c->total += delta;
    return c->total;
}

// 0 <= i <= n. Use the small inputs in check_visit.c. The array and
// action stay valid and unchanged. Only the separate counter is updated.
int visit(const struct Item *a, int i, int n, const struct Action *action) {
    if (i >= n) return 0;
    int here = 0;
    if (a[i].value > 0 && a[i].count > 0) {
        int delta = (a[i].value + 1) * (a[i].value + 1);
        here = action->run(action->env, delta);
    }
    int rest = visit(a, i + 1, n, action);
    return here + rest;
}

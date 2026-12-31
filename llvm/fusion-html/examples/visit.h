#ifndef GUIDE_VISIT_H
#define GUIDE_VISIT_H

struct Item { char tag; int value; short count; };
struct Counter { int total; int calls; };
struct Action {
    int (*run)(struct Counter *, int);
    struct Counter *env;
};

int deposit(struct Counter *c, int delta);
int visit(const struct Item *a, int i, int n, const struct Action *action);

#endif

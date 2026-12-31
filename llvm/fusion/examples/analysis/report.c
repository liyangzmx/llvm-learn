extern int sumAndCount(const int *, int, int *);

int report(const int *a, int n) {
    int skipped;
    int total = sumAndCount(a, n, &skipped);
    return total + skipped;
}

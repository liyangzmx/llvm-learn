// Chapter 18. Callers supply valid pointers, indices and representable results.
int read_at(const int *a, int i) {
    return a[i];
}

void write_at(int *a, int i, int value) {
    a[i] = value;
}

void bump(int *a, int *slot) {
    a[(*slot)++] += 2;
}

double after(int x, int y) {
    return (double)(x / y);
}

double before(int x, int y) {
    return (double)x / y;
}

int row_item(const int a[][3], int r) {
    return a[r][1];
}

int indirect_item(const int *a[3], int r) {
    return a[r][1];
}
